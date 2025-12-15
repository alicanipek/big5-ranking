let candidates = [];
const candidatesList = document.getElementById('candidatesList');
const rankingList = document.getElementById('rankingList');
const saveBtn = document.getElementById('saveBtn');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('searchInput');
let originalCandidates = [];
let filteredCandidates = [];

// Load candidates from JSON file
async function loadCandidates() {
    try {
        const response = await fetch('candidates.json');
        candidates = await response.json();
        originalCandidates = [...candidates];
        filteredCandidates = [...candidates];
        renderCandidates();
        createRankingSlots();
    } catch (error) {
        console.error('Error loading candidates:', error);
        // Fallback if JSON fails
        candidatesList.innerHTML = '<div class="empty-message">Error loading candidates</div>';
    }
}

function renderCandidates() {
    candidatesList.innerHTML = '';
    const preview = document.getElementById('previewTooltip');
    const previewImg = document.getElementById('previewImg');
    
    filteredCandidates.forEach(candidate => {
        const div = document.createElement('div');
        div.className = 'candidate-item';
        div.draggable = true;
        div.dataset.id = candidate.id;
        const imgPath = `images/${candidate.id}.jpg`;
        div.innerHTML = `
            <img src="${imgPath}" alt="${candidate.name}" class="candidate-img" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/%3E%3C/svg%3E'">
            <div class="candidate-info">
                <div class="candidate-name">${candidate.name}</div>
            </div>
        `;

        div.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextEmptySlot = findNextEmptySlot();
            if (nextEmptySlot) {
                setSlotContent(nextEmptySlot, candidate);
            }
        });

        div.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', candidate.id);
            div.classList.add('dragging');
        });

        div.addEventListener('dragend', () => {
            div.classList.remove('dragging');
        });

        div.addEventListener('mouseenter', (e) => {
            previewImg.src = imgPath;
            preview.style.display = 'block';
        });

        div.addEventListener('mousemove', (e) => {
            preview.style.left = (e.clientX + 20) + 'px';
            preview.style.top = (e.clientY + 20) + 'px';
        });

        div.addEventListener('mouseleave', () => {
            preview.style.display = 'none';
        });

        candidatesList.appendChild(div);
    });
}

function createRankingSlots() {
    rankingList.innerHTML = '';
    const preview = document.getElementById('previewTooltip');
    const previewImg = document.getElementById('previewImg');
    
    for (let i = 1; i <= 15; i++) {
        const slot = document.createElement('div');
        slot.className = 'ranking-slot';
        slot.dataset.position = i;
        slot.draggable = true;
        slot.innerHTML = `
            <div class="ranking-number">${i}</div>
            <div class="ranking-content">
                <img class="ranking-img" src="" alt="">
                <span class="ranking-name"></span>
                <button class="remove-btn">×</button>
            </div>
        `;

        const rankingImg = slot.querySelector('.ranking-img');
        
        rankingImg.addEventListener('mouseenter', (e) => {
            if (rankingImg.src && !rankingImg.src.includes('data:')) {
                previewImg.src = rankingImg.src;
                preview.style.display = 'block';
            }
        });

        rankingImg.addEventListener('mousemove', (e) => {
            if (rankingImg.src && !rankingImg.src.includes('data:')) {
                preview.style.left = (e.clientX + 20) + 'px';
                preview.style.top = (e.clientY + 20) + 'px';
            }
        });

        rankingImg.addEventListener('mouseleave', () => {
            preview.style.display = 'none';
        });

        slot.addEventListener('dragover', (e) => {
            e.preventDefault();
            slot.classList.add('drag-over');
        });

        slot.addEventListener('dragleave', () => {
            slot.classList.remove('drag-over');
        });

        slot.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            slot.classList.remove('drag-over');
            const candidateId = e.dataTransfer.getData('text/plain');
            const sourceSlot = e.dataTransfer.getData('sourceSlot');
            
            if (candidateId) {
                // Check if it's from ranking slot (has sourceSlot) or from left pane
                if (sourceSlot) {
                    // Swap between ranking slots
                    const sourceSl = document.querySelector(`[data-position="${sourceSlot}"]`);
                    if (sourceSl && sourceSl !== slot) {
                        swapSlots(sourceSl, slot);
                    }
                } else {
                    // Add from left pane
                    const candidate = candidates.find(c => c.id === candidateId);
                    if (candidate) {
                        setSlotContent(slot, candidate);
                    }
                }
            }
        });

        slot.addEventListener('dragstart', (e) => {
            if (slot.dataset.candidateId) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', slot.dataset.candidateId);
                e.dataTransfer.setData('sourceSlot', slot.dataset.position);
                slot.style.opacity = '0.5';
            } else {
                e.preventDefault();
            }
        });

        slot.addEventListener('dragend', () => {
            slot.style.opacity = '1';
        });

        const removeBtn = slot.querySelector('.remove-btn');
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            clearSlot(slot);
        });

        rankingList.appendChild(slot);
    }
}

function swapSlots(slot1, slot2) {
    const slot1Data = slot1.dataset.candidateId;
    const slot2Data = slot2.dataset.candidateId;

    if (slot1Data) {
        const candidate1 = candidates.find(c => c.id === slot1Data);
        if (candidate1) setSlotContent(slot2, candidate1);
    } else {
        clearSlot(slot2);
    }

    if (slot2Data) {
        const candidate2 = candidates.find(c => c.id === slot2Data);
        if (candidate2) setSlotContent(slot1, candidate2);
    } else {
        clearSlot(slot1);
    }
}

function setSlotContent(slot, candidate) {
    // Check if candidate already exists in another slot and remove from there
    const allSlots = document.querySelectorAll('.ranking-slot');
    allSlots.forEach(existingSlot => {
        if (existingSlot.dataset.candidateId === candidate.id && existingSlot !== slot) {
            clearSlot(existingSlot);
        }
    });

    slot.dataset.candidateId = candidate.id;
    slot.classList.add('filled');
    const imgPath = `images/${candidate.id}.jpg`;
    slot.querySelector('.ranking-img').src = imgPath;
    slot.querySelector('.ranking-img').alt = candidate.name;
    slot.querySelector('.ranking-name').textContent = candidate.name;
}

function clearSlot(slot) {
    delete slot.dataset.candidateId;
    slot.classList.remove('filled');
    slot.querySelector('.ranking-img').src = '';
    slot.querySelector('.ranking-name').textContent = '';
}

function findNextEmptySlot() {
    const allSlots = document.querySelectorAll('.ranking-slot');
    for (let slot of allSlots) {
        if (!slot.dataset.candidateId) {
            return slot;
        }
    }
    return null;
}

function sortCandidates(sortBy) {
    if (sortBy === 'original') {
        candidates = [...originalCandidates];
    } else if (sortBy === 'asc') {
        candidates = [...candidates].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'desc') {
        candidates = [...candidates].sort((a, b) => b.name.localeCompare(a.name));
    }
    filteredCandidates = [...candidates];
    renderCandidates();
}

sortSelect.addEventListener('change', (e) => {
    sortCandidates(e.target.value);
});

searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    if (searchTerm === '') {
        filteredCandidates = [...candidates];
    } else {
        filteredCandidates = candidates.filter(c => 
            c.name.toLowerCase().includes(searchTerm)
        );
    }
    renderCandidates();
});

async function saveAsImage() {
    saveBtn.disabled = true;
    saveBtn.style.display = 'none';

    try {
        const rightPane = document.querySelector('.right-pane');
        const rankingList = document.querySelector('.ranking-list');
        const header = document.querySelector('.right-header');
        const titleSpan = header.querySelector('span');
        
        // Store original title
        const originalTitle = titleSpan.textContent;
        
        // Update title with username
        titleSpan.textContent = `Benim Big 5 Top 15 Sıralamam`;
        
        // Get the total height needed
        const headerHeight = header.offsetHeight;
        const contentScrollHeight = rankingList.scrollHeight;
        const totalHeight = headerHeight + contentScrollHeight;
        
        // Store original styles
        const originalRightPaneHeight = rightPane.style.height;
        const originalRightPaneMinHeight = rightPane.style.minHeight;
        const originalListHeight = rankingList.style.height;
        const originalListMaxHeight = rankingList.style.maxHeight;
        const originalListOverflow = rankingList.style.overflow;
        
        // Temporarily expand to show all content
        rightPane.style.height = totalHeight + 'px';
        rightPane.style.minHeight = 'unset';
        rankingList.style.height = contentScrollHeight + 'px';
        rankingList.style.maxHeight = 'none';
        rankingList.style.overflow = 'visible';
        
        // Add small delay to let DOM update
        await new Promise(resolve => setTimeout(resolve, 150));
        
        const canvas = await html2canvas(rightPane, {
            allowTaint: true,
            useCORS: true,
            backgroundColor: '#ffffff',
            scale: 2,
            logging: false
        });

        // Restore original styles immediately
        rightPane.style.height = originalRightPaneHeight;
        rightPane.style.minHeight = originalRightPaneMinHeight;
        rankingList.style.height = originalListHeight;
        rankingList.style.maxHeight = originalListMaxHeight;
        rankingList.style.overflow = originalListOverflow;
        
        // Restore original title
        titleSpan.textContent = originalTitle;

        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `ranking-${new Date().toISOString().slice(0, 10)}.png`;
        link.click();
    } catch (error) {
        console.error('Error saving image:', error);
        alert('Error saving image. Please try again.');
    } finally {
        saveBtn.disabled = false;
        saveBtn.style.display = 'block';
    }
}

saveBtn.addEventListener('click', saveAsImage);

// Load candidates on page load
loadCandidates();

/* -------------------------------------------------------------
 * BigQuery Release Notes Dashboard JS Core Logic
 * Handles API fetching, parsing, rendering, search/filtering,
 * selection states, and Twitter Web Intent integration.
 * ------------------------------------------------------------- */

// Global state variables
let releaseNotesData = [];
let selectedUpdate = null;
let currentFilters = {
    search: '',
    type: 'all' // 'all', 'feature', 'change', 'other'
};

// DOM Elements
const elements = {
    timelineContainer: document.getElementById('timeline-container'),
    loadingState: document.getElementById('loading-state'),
    emptyState: document.getElementById('empty-state'),
    errorState: document.getElementById('error-state'),
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    refreshText: document.getElementById('refresh-text'),
    
    // Stats
    statTotalEntries: document.getElementById('stat-total-entries'),
    statTotalUpdates: document.getElementById('stat-total-updates'),
    statFeaturesCount: document.getElementById('stat-features-count'),
    statChangesCount: document.getElementById('stat-changes-count'),
    statOthersCount: document.getElementById('stat-others-count'),
    
    // Filtering
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    typeFilterButtons: document.querySelectorAll('.type-filter-btn'),
    activeFiltersInfo: document.getElementById('active-filters-info'),
    filterSummaryText: document.getElementById('filter-summary-text'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    
    // Tweeting
    globalTweetCard: document.getElementById('global-tweet-card'),
    tweetPreviewText: document.getElementById('tweet-preview-text'),
    tweetPreviewContainer: document.getElementById('tweet-preview-container'),
    tweetBtnSubmit: document.getElementById('tweet-btn-submit'),

    // Export
    exportBtn: document.getElementById('export-btn'),

    // Theme Toggle
    themeToggle: document.getElementById('theme-toggle-input'),

    // Toast Notification
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// Initial Setup
document.addEventListener('DOMContentLoaded', () => {
    // Restore saved theme preference before first render
    if (localStorage.getItem('bq-theme') === 'light') {
        document.body.classList.add('light-mode');
        elements.themeToggle.checked = true;
    }
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Button Click
    elements.refreshBtn.addEventListener('click', fetchReleaseNotes);
    elements.retryBtn.addEventListener('click', fetchReleaseNotes);

    // Search Input Typing
    elements.searchInput.addEventListener('input', (e) => {
        currentFilters.search = e.target.value.toLowerCase().trim();
        toggleSearchClearBtn();
        applyFiltersAndRender();
    });

    // Clear Search Input Click
    elements.searchClearBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        currentFilters.search = '';
        toggleSearchClearBtn();
        applyFiltersAndRender();
        elements.searchInput.focus();
    });

    // Type Filter Buttons Selection
    elements.typeFilterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.typeFilterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilters.type = btn.dataset.type;
            applyFiltersAndRender();
        });
    });

    // Reset Filters Header Button
    elements.resetFiltersBtn.addEventListener('click', resetFilters);

    // Global Twitter Share Button Click
    elements.tweetBtnSubmit.addEventListener('click', () => {
        if (selectedUpdate) {
            shareOnTwitter(selectedUpdate);
        }
    });

    // Export CSV Button Click
    elements.exportBtn.addEventListener('click', exportToCSV);

    // Theme Toggle Switch
    elements.themeToggle.addEventListener('change', () => {
        const isLight = elements.themeToggle.checked;
        document.body.classList.toggle('light-mode', isLight);
        localStorage.setItem('bq-theme', isLight ? 'light' : 'dark');
        showToast(isLight ? '☀️ Switched to Light Mode' : '🌙 Switched to Dark Mode');
    });
}

// Fetch Data from Python Flask API
async function fetchReleaseNotes() {
    showState('loading');
    elements.refreshIcon.classList.add('spinning');
    elements.refreshBtn.disabled = true;
    elements.refreshText.textContent = "Loading...";

    try {
        const response = await fetch('/api/release-notes');
        const result = await response.json();
        
        if (result.success && result.data) {
            releaseNotesData = result.data;
            calculateStats(releaseNotesData);
            applyFiltersAndRender();
            showState('content');
            elements.exportBtn.disabled = false;
            showToast("Release notes feed updated successfully!");
        } else {
            throw new Error(result.error || "Invalid response format from feed server.");
        }
    } catch (error) {
        console.error("API Fetch Error:", error);
        elements.errorMessage.textContent = error.message;
        showState('error');
    } finally {
        elements.refreshIcon.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
        elements.refreshText.textContent = "Refresh Feed";
    }
}

// Show/Hide UI States (loading, content, empty, error)
function showState(state) {
    elements.loadingState.style.display = state === 'loading' ? 'flex' : 'none';
    elements.timelineContainer.style.display = state === 'content' ? 'flex' : 'none';
    elements.emptyState.style.display = state === 'empty' ? 'flex' : 'none';
    elements.errorState.style.display = state === 'error' ? 'flex' : 'none';
}

// Calculate Summary Statistics
function calculateStats(data) {
    let daysCount = data.length;
    let totalUpdates = 0;
    let featuresCount = 0;
    let changesCount = 0;
    let othersCount = 0;

    data.forEach(entry => {
        entry.updates.forEach(update => {
            totalUpdates++;
            const typeLower = update.type.toLowerCase();
            if (typeLower.includes('feature')) {
                featuresCount++;
            } else if (typeLower.includes('change')) {
                changesCount++;
            } else {
                othersCount++;
            }
        });
    });

    elements.statTotalEntries.textContent = daysCount;
    elements.statTotalUpdates.textContent = totalUpdates;
    elements.statFeaturesCount.textContent = featuresCount;
    elements.statChangesCount.textContent = changesCount;
    elements.statOthersCount.textContent = othersCount;
}

// Clear search input button visibility
function toggleSearchClearBtn() {
    if (elements.searchInput.value.length > 0) {
        elements.searchClearBtn.style.display = 'block';
    } else {
        elements.searchClearBtn.style.display = 'none';
    }
}

// Reset all search and filters back to default
function resetFilters() {
    elements.searchInput.value = '';
    currentFilters.search = '';
    toggleSearchClearBtn();
    
    elements.typeFilterButtons.forEach(b => b.classList.remove('active'));
    document.querySelector('.type-filter-btn[data-type="all"]').classList.add('active');
    currentFilters.type = 'all';

    applyFiltersAndRender();
}

// Apply Active Filters and Re-Render feed
function applyFiltersAndRender() {
    // Clear selection when filters change to avoid out of sync UI
    clearSelection();

    const filteredData = [];
    let isFilterActive = currentFilters.search !== '' || currentFilters.type !== 'all';

    releaseNotesData.forEach(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            // 1. Filter by update type
            const typeLower = update.type.toLowerCase();
            let typeMatches = false;
            
            if (currentFilters.type === 'all') {
                typeMatches = true;
            } else if (currentFilters.type === 'feature') {
                typeMatches = typeLower.includes('feature');
            } else if (currentFilters.type === 'change') {
                typeMatches = typeLower.includes('change');
            } else if (currentFilters.type === 'other') {
                typeMatches = !typeLower.includes('feature') && !typeLower.includes('change');
            }

            // 2. Filter by search text query
            let searchMatches = true;
            if (currentFilters.search !== '') {
                const textContent = update.text.toLowerCase();
                const typeText = update.type.toLowerCase();
                searchMatches = textContent.includes(currentFilters.search) || typeText.includes(currentFilters.search);
            }

            return typeMatches && searchMatches;
        });

        if (matchingUpdates.length > 0) {
            filteredData.push({
                ...entry,
                updates: matchingUpdates
            });
        }
    });

    // Toggle Active Filters Info Banner
    if (isFilterActive) {
        elements.activeFiltersInfo.style.display = 'flex';
        let totalFiltered = filteredData.reduce((acc, curr) => acc + curr.updates.length, 0);
        elements.filterSummaryText.textContent = `Found ${totalFiltered} update(s) matching filters.`;
    } else {
        elements.activeFiltersInfo.style.display = 'none';
    }

    if (filteredData.length === 0) {
        showState('empty');
    } else {
        showState('content');
        renderTimeline(filteredData);
    }
}

// Render Timeline to DOM
function renderTimeline(data) {
    elements.timelineContainer.innerHTML = '';

    data.forEach(entry => {
        const timelineItem = document.createElement('div');
        timelineItem.className = 'timeline-item';

        const timelineDot = document.createElement('div');
        timelineDot.className = 'timeline-dot';

        const header = document.createElement('div');
        header.className = 'timeline-date-header';
        header.innerHTML = `<i class="fa-regular fa-calendar-days"></i> ${entry.date}`;

        const listContainer = document.createElement('div');
        listContainer.className = 'update-cards-list';

        entry.updates.forEach((update, idx) => {
            const updateCard = document.createElement('div');
            updateCard.className = 'update-card';
            
            // Generate class name based on update type
            const typeLower = update.type.toLowerCase();
            let badgeClass = 'badge-other';
            let iconClass = 'fa-solid fa-code';
            
            if (typeLower.includes('feature')) {
                badgeClass = 'badge-feature';
                iconClass = 'fa-solid fa-star';
            } else if (typeLower.includes('change')) {
                badgeClass = 'badge-change';
                iconClass = 'fa-solid fa-clock-rotate-left';
            }

            // Create Unique ID for DOM reference
            const updateId = `${entry.id || entry.date.replace(/[^a-zA-Z0-9]/g, '_')}_${idx}`;
            updateCard.id = updateId;

            updateCard.innerHTML = `
                <div class="update-card-header">
                    <span class="badge ${badgeClass}"><i class="${iconClass}"></i> ${update.type}</span>
                    <div class="card-controls">
                        <button class="copy-action-btn" title="Copy update text to clipboard">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                        <button class="tweet-action-btn" title="Tweet about this specific update">
                            <i class="fa-brands fa-x-twitter"></i>
                        </button>
                        <div class="select-indicator"><i class="fa-solid fa-check"></i></div>
                    </div>
                </div>
                <div class="update-card-content">
                    ${update.html}
                </div>
            `;

            // Card click: Select update
            updateCard.addEventListener('click', (e) => {
                // If they clicked the share button directly, handle sharing and prevent default selection toggle
                if (e.target.closest('.tweet-action-btn')) {
                    shareOnTwitter(update);
                    return;
                }
                // If they clicked the copy button directly, copy and stop propagation
                if (e.target.closest('.copy-action-btn')) {
                    const copyBtn = updateCard.querySelector('.copy-action-btn');
                    copyToClipboard(update, copyBtn);
                    return;
                }
                toggleSelectUpdate(updateCard, update);
            });

            listContainer.appendChild(updateCard);
        });

        timelineItem.appendChild(timelineDot);
        timelineItem.appendChild(header);
        timelineItem.appendChild(listContainer);
        elements.timelineContainer.appendChild(timelineItem);
    });
}

// Toggle Update selection state
function toggleSelectUpdate(cardElement, updateObj) {
    const isSelected = cardElement.classList.contains('selected');
    
    // Clear all other selections
    document.querySelectorAll('.update-card').forEach(card => {
        card.classList.remove('selected');
    });

    if (isSelected) {
        clearSelection();
    } else {
        cardElement.classList.add('selected');
        selectedUpdate = updateObj;
        updateTweetConsole(updateObj);
    }
}

// Clear Selection details
function clearSelection() {
    selectedUpdate = null;
    document.querySelectorAll('.update-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // Reset Tweet console
    elements.globalTweetCard.classList.add('card-disabled');
    elements.tweetPreviewContainer.innerHTML = '<div class="empty-tweet-preview">No update selected</div>';
    elements.tweetBtnSubmit.disabled = true;
}

// Update Twitter Composer Box
function updateTweetConsole(update) {
    elements.globalTweetCard.classList.remove('card-disabled');
    elements.tweetBtnSubmit.disabled = false;

    // Build Twitter Intent text limits
    const rawText = update.text;
    const updateHeader = `BigQuery Update [${update.type}]: `;
    const linkText = `\n\nRead details: https://cloud.google.com/bigquery/docs/release-notes`;
    
    // Calculate space for description
    const totalMax = 280;
    const reservedSpace = updateHeader.length + linkText.length + 22; // Header + Link + Tags space
    const maxDescLength = totalMax - reservedSpace;

    let finalDesc = rawText;
    if (rawText.length > maxDescLength) {
        finalDesc = rawText.substring(0, maxDescLength - 3) + "...";
    }

    elements.tweetPreviewContainer.innerHTML = `
        <div class="tweet-preview-body">
            <div class="tweet-user">
                <div class="tweet-avatar">BQ</div>
                <div>
                    <div class="tweet-user-name">BigQuery Updates</div>
                    <div class="tweet-user-handle">@BigQueryRelease</div>
                </div>
            </div>
            <div class="tweet-text" id="tweet-preview-text">
                <strong style="color: var(--accent-blue)">${updateHeader}</strong>${finalDesc}${linkText}
            </div>
            <div class="tweet-meta">#GoogleCloud #BigQuery</div>
        </div>
    `;
}

// Open Twitter Web Intent sharing window
function shareOnTwitter(update) {
    const updateHeader = `BigQuery Update [${update.type}]: `;
    const linkText = `\n\nRead details: https://cloud.google.com/bigquery/docs/release-notes`;
    
    // Calculate length limitations (Max 280 characters for Twitter posts)
    const totalMax = 280;
    const tags = " #GoogleCloud #BigQuery";
    const reservedSpace = updateHeader.length + linkText.length + tags.length;
    const maxDescLength = totalMax - reservedSpace;

    let finalDesc = update.text;
    if (finalDesc.length > maxDescLength) {
        finalDesc = finalDesc.substring(0, maxDescLength - 3) + "...";
    }

    const tweetText = `${updateHeader}${finalDesc}${linkText}${tags}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    // Open a popup dialog for tweet composing
    const width = 550, height = 420;
    const left = (window.innerWidth - width) / 2;
    const top = (window.innerHeight - height) / 2;
    
    window.open(
        twitterUrl,
        'TwitterShare',
        `width=${width},height=${height},left=${left},top=${top},status=0,resizable=1`
    );
    showToast("Twitter sharing portal opened!");
}

// Show Toast notification popup
function showToast(message) {
    elements.toastMessage.textContent = message;
    elements.toast.classList.add('show');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// Copy individual update text to clipboard
async function copyToClipboard(update, btnElement) {
    const textToCopy = `[${update.type}] ${update.text}`;

    try {
        await navigator.clipboard.writeText(textToCopy);

        // Visual feedback: swap icon to checkmark temporarily
        const icon = btnElement.querySelector('i');
        btnElement.classList.add('copied');
        icon.className = 'fa-solid fa-check';

        showToast('Update copied to clipboard!');

        setTimeout(() => {
            btnElement.classList.remove('copied');
            icon.className = 'fa-regular fa-copy';
        }, 2000);

    } catch (err) {
        // Fallback for older browsers that don't support clipboard API
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);

        showToast('Update copied to clipboard!');
    }
}

// Export all currently visible (filtered) release notes to a CSV file
function exportToCSV() {
    // Gather the currently visible filtered data by re-applying filters
    const filteredData = [];

    releaseNotesData.forEach(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            const typeLower = update.type.toLowerCase();
            let typeMatches = false;

            if (currentFilters.type === 'all') {
                typeMatches = true;
            } else if (currentFilters.type === 'feature') {
                typeMatches = typeLower.includes('feature');
            } else if (currentFilters.type === 'change') {
                typeMatches = typeLower.includes('change');
            } else {
                typeMatches = !typeLower.includes('feature') && !typeLower.includes('change');
            }

            let searchMatches = true;
            if (currentFilters.search !== '') {
                searchMatches =
                    update.text.toLowerCase().includes(currentFilters.search) ||
                    update.type.toLowerCase().includes(currentFilters.search);
            }

            return typeMatches && searchMatches;
        });

        if (matchingUpdates.length > 0) {
            filteredData.push({ ...entry, updates: matchingUpdates });
        }
    });

    if (filteredData.length === 0) {
        showToast('No data to export — adjust your filters first.');
        return;
    }

    // Build CSV content
    // Helper: escape a value for CSV (wrap in quotes, escape inner quotes)
    const escapeCSV = (val) => `"${String(val).replace(/"/g, '""')}"`;

    const headers = ['Date', 'Type', 'Content', 'Source URL'];
    const rows = [];

    filteredData.forEach(entry => {
        entry.updates.forEach(update => {
            const sourceUrl = `https://cloud.google.com/bigquery/docs/release-notes#${entry.date.replace(/\s/g, '_')}`;
            rows.push([
                escapeCSV(entry.date),
                escapeCSV(update.type),
                escapeCSV(update.text),
                escapeCSV(sourceUrl)
            ].join(','));
        });
    });

    const csvContent = [headers.join(','), ...rows].join('\r\n');

    // Trigger file download with UTF-8 BOM for Excel compatibility
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const filename = `bigquery-release-notes-${timestamp}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the object URL
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast(`Exported ${rows.length} update(s) to ${filename}`);
}

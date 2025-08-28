// Background service worker for YouTube AI Analyzer
console.log('YouTube AI Analyzer: Background service worker started');

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('YouTube AI Analyzer: Extension installed');
        
        // Set default settings
        chrome.storage.local.set({
            settings: {
                autoExtract: true,
                backendUrl: 'http://localhost:8000',
                model: 'nomic-embed-text'
            }
        });
    }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getSettings') {
        chrome.storage.local.get(['settings'], (result) => {
            sendResponse(result.settings || {});
        });
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'updateSettings') {
        chrome.storage.local.set({ settings: request.settings }, () => {
            sendResponse({ success: true });
        });
        return true;
    }
    
    if (request.action === 'getCurrentTab') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            sendResponse(tabs[0]);
        });
        return true;
    }
    
    if (request.action === 'executeScript') {
        chrome.scripting.executeScript({
            target: { tabId: request.tabId },
            function: request.function
        }, (results) => {
            sendResponse(results);
        });
        return true;
    }
});

// Handle tab updates to detect YouTube video changes
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url && tab.url.includes('youtube.com/watch')) {
        console.log('YouTube AI Analyzer: YouTube video page loaded');
        
        // Notify content script that page has loaded
        chrome.tabs.sendMessage(tabId, { action: 'pageLoaded' }).catch(() => {
            // Content script not ready yet, ignore
        });
    }
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
    if (tab.url && tab.url.includes('youtube.com/watch')) {
        // Open popup or perform action
        console.log('YouTube AI Analyzer: Extension icon clicked on YouTube video');
    }
});

// Handle context menu creation
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'analyzeVideo',
        title: 'Analyze with AI',
        contexts: ['page'],
        documentUrlPatterns: ['*://*.youtube.com/watch*']
    });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'analyzeVideo') {
        console.log('YouTube AI Analyzer: Context menu clicked');
        // You can add additional functionality here
    }
});

// Handle storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.settings) {
        console.log('YouTube AI Analyzer: Settings updated');
    }
});

// Handle extension startup
chrome.runtime.onStartup.addListener(() => {
    console.log('YouTube AI Analyzer: Extension started');
});

// Handle extension shutdown
chrome.runtime.onSuspend.addListener(() => {
    console.log('YouTube AI Analyzer: Extension suspended');
});

// Utility function to check if URL is a YouTube video
function isYouTubeVideo(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname === 'www.youtube.com' && 
               urlObj.pathname === '/watch' && 
               urlObj.searchParams.has('v');
    } catch {
        return false;
    }
}

// Function to get video ID from URL
function extractVideoId(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.searchParams.get('v');
    } catch {
        return null;
    }
}
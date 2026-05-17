chrome.runtime.onInstalled.addListener(function() {
  chrome.storage.sync.set({
    autoShow: true,
    readAloud: false,
    summaryLength: 'medium',
    notes: []
  });
});
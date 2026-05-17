document.addEventListener('DOMContentLoaded', function() {
  // Test button
  document.getElementById('test-now').addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {action: 'test'}, function(response) {
          if (chrome.runtime.lastError) {
            alert('Please refresh the page first, then test again.');
          }
        });
      }
    });
  });
  
  // How to button
  document.getElementById('how-to').addEventListener('click', function() {
    alert("HOW TO USE:\n\n1. Go to any webpage (Wikipedia, news, etc.)\n2. Select at least 3-4 sentences of text\n3. A floating toolbar will appear\n4. Click any feature to use it\n\nIf toolbar doesn't appear:\n• Refresh the page\n• Select more text\n• Make sure extension is enabled");
  });
});
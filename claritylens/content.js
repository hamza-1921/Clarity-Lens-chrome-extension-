// ========== PREVENT DUPLICATE LOADING ==========

alert("🔥 CONTENT SCRIPT JUST RAN");
console.log("🔥 RUN AT", Date.now());

(function() {
  // Safe teardown from previous runs
  if (window.clarityLensCleanup) {
      window.clarityLensCleanup();
  }

  // Register new cleanup for THIS version
  window.clarityLensCleanup = () => {
      document.querySelectorAll(
          '.clarity-toolbar, .clarity-modal, .clarity-overlay'
      ).forEach(el => el.remove());

      document.removeEventListener('mouseup', window.__clarityHandleMouseUp);
  };

  console.log('🎯 Clarity Lens loaded');

  // ========== SIMPLE CONFIG ==========
  const FEATURES = [
      { emoji: '🚀', text: 'TL;DR', id: 'tldr' },
      { emoji: '🧠', text: 'ELI5', id: 'eli5' },
      { emoji: '🎯', text: 'Simplify', id: 'simplify' },
      { emoji: '⚡', text: 'Speed Read', id: 'speed' },
      { emoji: '📖', text: 'Read Aloud', id: 'read' },
      { emoji: '🔍', text: 'Fact Check', id: 'fact' },
      { emoji: '🧠', text: 'Mind Map', id: 'mindmap' },
      { emoji: '📚', text: 'Save', id: 'save' },
      { emoji: '🎯', text: 'Focus', id: 'focus' },
      { emoji: '💬', text: 'Debate', id: 'debate' }
  ];

  // ========== STATE ==========
  let currentToolbar = null;
  let closeClickHandler = null;

  // ========== LOAD API ==========
  let api = null;
  
  // Function to load the FreeAPIs class
  function initAPI() {
    if (window.FreeAPIs) {
      api = new window.FreeAPIs();
      console.log('✅ API loaded successfully');
    } else {
      console.log('⚠️ API not loaded, using fallback methods');
      // Create a mock API with fallback methods
      api = {
        summarize: async (text) => getSummary(text),
        simplify: async (text) => simplifyText(text),
        factCheck: async (text) => checkFacts(text),
        generateDebate: async (text) => generateDebate(text),
        createMindMapData: (text) => createMindMap(text),
        applyBionicReading: (text) => formatSpeedRead(text).replace(/<\/?div[^>]*>/g, '').replace(/<b>/g, '<span class="clarity-bionic-word"><b>').replace(/<\/b>/g, '</b></span>')
      };
    }
  }

  // ========== SAFE EVENT LISTENER ==========
  function initEventListeners() {
      // Clean up any existing listeners first
      document.removeEventListener('mouseup', handleMouseUp);
      
      // Add new listener
      document.addEventListener('mouseup', handleMouseUp);
  }

  function handleMouseUp(e) {
      // Use requestAnimationFrame for better performance
      requestAnimationFrame(() => {
          try {
              const selection = window.getSelection();
              const text = selection.toString().trim();
              
              // Show toolbar for selections > 20 characters
              if (text.length > 20) {
                  showToolbar(text, e.clientX, e.clientY);
              } else {
                  removeToolbar();
              }
          } catch (error) {
              console.log('Selection error:', error);
          }
      });
  }
  
  window.__clarityHandleMouseUp = handleMouseUp;

  // ========== TOOLBAR FUNCTIONS ==========
  function showToolbar(text, x, y) {
      removeToolbar();
      
      // Create toolbar
      const toolbar = document.createElement('div');
      toolbar.className = 'clarity-toolbar';
      toolbar.id = 'clarity-toolbar-' + Date.now();
      
      // Position - ensure it's visible
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const toolbarWidth = 320;
      const toolbarHeight = 150;
      
      let left = x;
      let top = y + 15;
      
      // Adjust if near right edge
      if (left + toolbarWidth > viewportWidth - 20) {
          left = viewportWidth - toolbarWidth - 20;
      }
      
      // Adjust if near bottom edge
      if (top + toolbarHeight > viewportHeight - 20) {
          top = y - toolbarHeight - 15;
      }
      
      // Ensure minimum margins
      left = Math.max(20, Math.min(left, viewportWidth - toolbarWidth - 20));
      top = Math.max(20, Math.min(top, viewportHeight - toolbarHeight - 20));
      
      toolbar.style.left = left + 'px';
      toolbar.style.top = top + 'px';
      
      // Add feature buttons
      FEATURES.forEach(feature => {
          const button = document.createElement('button');
          button.className = 'clarity-btn';
          button.innerHTML = `<span>${feature.emoji}</span><br><small>${feature.text}</small>`;
          button.title = feature.text;
          
          button.addEventListener('click', async (event) => {
              event.stopPropagation();
              await handleFeature(feature.id, text);
              removeToolbar();
          });
          
          toolbar.appendChild(button);
      });
      
      // Add close button
      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = '×';
      closeBtn.style.cssText = `
          position: absolute;
          top: 5px;
          right: 5px;
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          color: #666;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
      `;
      closeBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          removeToolbar();
      });
      toolbar.appendChild(closeBtn);
      
      // Add to page
      document.body.appendChild(toolbar);
      currentToolbar = toolbar;
      
      // Auto-close on outside click
      if (closeClickHandler) {
          document.removeEventListener('click', closeClickHandler);
      }
      
      closeClickHandler = (clickEvent) => {
          if (toolbar && !toolbar.contains(clickEvent.target)) {
              removeToolbar();
          }
      };
      
      // Small delay to prevent immediate close
      setTimeout(() => {
          document.addEventListener('click', closeClickHandler);
      }, 10);
  }

  function removeToolbar() {
      if (currentToolbar && currentToolbar.parentNode) {
          try {
              document.body.removeChild(currentToolbar);
          } catch (e) {
              // Toolbar already removed
          }
          currentToolbar = null;
      }
      
      if (closeClickHandler) {
          document.removeEventListener('click', closeClickHandler);
          closeClickHandler = null;
      }
  }

  // ========== FEATURE HANDLERS ==========
  async function handleFeature(featureId, text) {
      console.log('Handling feature:', featureId);
      
      // Make sure API is initialized
      if (!api) initAPI();
      
      try {
          switch(featureId) {
              case 'tldr':
                  const summary = await api.summarize(text);
                  showModal('🚀 TL;DR', summary);
                  break;
              case 'eli5':
                  const simplified = await api.simplify(text);
                  showModal('🧠 ELI5', simplified);
                  break;
              case 'simplify':
                  const simpleText = await api.simplify(text);
                  showModal('🎯 Simplified', simpleText);
                  break;
              case 'speed':
                  const speedText = api.applyBionicReading(text);
                  showModal('⚡ Speed Read', formatSpeedReadWithStats(text, speedText));
                  break;
              case 'read':
                  readTextAloud(text);
                  break;
              case 'fact':
                  const factCheckResult = await api.factCheck(text);
                  showModal('🔍 Fact Check', factCheckResult);
                  break;
              case 'mindmap':
                  const mindMapData = api.createMindMapData(text);
                  showModal('🧠 Mind Map', formatMindMap(mindMapData));
                  break;
              case 'save':
                  saveText(text);
                  break;
              case 'focus':
                  showModal('🎯 Focus Mode', highlightImportant(text));
                  break;
              case 'debate':
                  const debateResult = await api.generateDebate(text);
                  showModal('💬 Debate Analysis', debateResult);
                  break;
          }
      } catch (error) {
          console.error('Feature error:', error);
          // Fallback to basic functions if API fails
          fallbackFeature(featureId, text);
      }
  }

  // Fallback functions if API fails
  function fallbackFeature(featureId, text) {
      switch(featureId) {
          case 'tldr':
              showModal('🚀 TL;DR', getSummary(text));
              break;
          case 'eli5':
          case 'simplify':
              showModal('🎯 Simplified', simplifyText(text));
              break;
          case 'speed':
              showModal('⚡ Speed Read', formatSpeedRead(text));
              break;
          case 'read':
              readTextAloud(text);
              break;
          case 'fact':
              showModal('🔍 Fact Check', checkFacts(text));
              break;
          case 'mindmap':
              showModal('🧠 Mind Map', createMindMap(text));
              break;
          case 'save':
              saveText(text);
              break;
          case 'focus':
              showModal('🎯 Focus Mode', highlightImportant(text));
              break;
          case 'debate':
              showModal('💬 Debate Points', generateDebate(text));
              break;
      }
  }

  // ========== FALLBACK FEATURE IMPLEMENTATIONS ==========
  function getSummary(text) {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
      if (sentences.length <= 3) return text;
      
      const summary = [
          sentences[0],
          sentences[Math.floor(sentences.length / 2)],
          sentences[sentences.length - 2]
      ].filter(Boolean).join('. ') + '.';
      
      return `📝 Summary (${sentences.length} sentences → 3 key points):\n\n${summary}`;
  }

  function simplifyText(text) {
      const simpleMap = {
          'utilize': 'use', 'approximately': 'about', 'demonstrate': 'show',
          'facilitate': 'help', 'implement': 'use', 'optimal': 'best',
          'terminate': 'end', 'additional': 'more', 'endeavor': 'try',
          'acquire': 'get', 'consequently': 'so', 'nevertheless': 'but',
          'furthermore': 'also', 'individual': 'person', 'purchase': 'buy'
      };
      
      let simple = text;
      Object.entries(simpleMap).forEach(([complex, simpleWord]) => {
          const regex = new RegExp(`\\b${complex}\\b`, 'gi');
          simple = simple.replace(regex, simpleWord);
      });
      
      return `🎯 Simplified Text:\n\n${simple}\n\n💡 Replaced ${Object.keys(simpleMap).length} complex words with simpler ones.`;
  }

  function formatSpeedRead(text) {
      const words = text.split(' ');
      const bionic = words.map(word => {
          if (word.length > 3) {
              const boldLength = Math.ceil(word.length / 2);
              return `<b>${word.substring(0, boldLength)}</b>${word.substring(boldLength)}`;
          }
          return word;
      }).join(' ');
      
      const wordCount = words.length;
      const readTime = Math.ceil(wordCount / 250);
      
      return `<div style="font-size: 16px; line-height: 1.6;">${bionic}</div>
      <div style="margin-top: 15px; padding: 10px; background: #f0f8ff; border-radius: 8px;">
          <strong>📊 Reading Stats:</strong><br>
          • Words: ${wordCount}<br>
          • Normal time: ${readTime} minute${readTime !== 1 ? 's' : ''}<br>
          • Bionic reading: ~${Math.ceil(readTime * 0.7)} minute${Math.ceil(readTime * 0.7) !== 1 ? 's' : ''}<br>
          • Tip: Focus on bold parts
      </div>`;
  }

  function formatSpeedReadWithStats(text, bionicText) {
      const wordCount = text.split(' ').length;
      const readTime = Math.ceil(wordCount / 250);
      
      return `<div style="font-size: 16px; line-height: 1.6;">${bionicText}</div>
      <div style="margin-top: 15px; padding: 10px; background: #f0f8ff; border-radius: 8px;">
          <strong>📊 Reading Stats:</strong><br>
          • Words: ${wordCount}<br>
          • Normal time: ${readTime} minute${readTime !== 1 ? 's' : ''}<br>
          • Bionic reading: ~${Math.ceil(readTime * 0.7)} minute${Math.ceil(readTime * 0.7) !== 1 ? 's' : ''}<br>
          • Tip: Focus on bold parts
      </div>`;
  }

  function readTextAloud(text) {
      if ('speechSynthesis' in window) {
          // Cancel any ongoing speech
          window.speechSynthesis.cancel();
          
          const utterance = new SpeechSynthesisUtterance(text.substring(0, 500));
          utterance.rate = 1.0;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
          
          // Get available voices
          const voices = window.speechSynthesis.getVoices();
          if (voices.length > 0) {
              utterance.voice = voices.find(v => v.lang.startsWith('en')) || voices[0];
          }
          
          window.speechSynthesis.speak(utterance);
          showModal('📖 Reading Aloud', 'Text is being read aloud. Use browser controls to stop.');
      } else {
          showModal('❌ Not Supported', 'Text-to-speech is not available in this browser.');
      }
  }

  function checkFacts(text) {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
      const words = text.toLowerCase().match(/\b\w{5,}\b/g) || [];
      const uniqueWords = [...new Set(words)].slice(0, 4);
      
      let result = `🔍 Fact Check Analysis\n\n`;
      result += `📊 Found ${sentences.length} substantial statements\n\n`;
      result += `🎯 Key Topics: ${uniqueWords.join(', ') || 'General'}\n\n`;
      result += `✅ Verification Steps:\n`;
      result += `1. Check dates mentioned\n`;
      result += `2. Search "${uniqueWords[0] || 'topic'} verified sources"\n`;
      result += `3. Cross-reference with reliable sites\n`;
      result += `4. Look for recent studies\n\n`;
      result += `🔗 Quick Search: "${uniqueWords.join(' ')} fact check"`;
      
      return result;
  }

  function createMindMap(text) {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim());
      const mainIdea = sentences[0]?.substring(0, 50) + '...' || 'Main Topic';
      
      const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
      const freq = {};
      words.forEach(w => freq[w] = (freq[w] || 0) + 1);
      
      const concepts = Object.entries(freq)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([word]) => word);
      
      let result = `🧠 Mind Map Structure\n\n`;
      result += `🎯 Central Idea:\n"${mainIdea}"\n\n`;
      result += `🌿 Main Concepts:\n`;
      concepts.forEach((concept, i) => {
          result += `${i + 1}. ${concept}\n`;
      });
      result += `\n💡 How to Build:\n`;
      result += `1. Write "${mainIdea}" in center\n`;
      result += `2. Add branches for each concept\n`;
      result += `3. Connect related ideas\n`;
      result += `4. Add examples or details`;
      
      return result;
  }

  function formatMindMap(data) {
      if (!data || !data.branches) return createMindMap('');
      
      return `🧠 Mind Map Structure\n\n🎯 Central Idea:\n"${data.centralIdea}"\n\n🌿 Main Branches:\n` +
          data.branches.map((branch, i) => 
              `${i+1}. ${branch.concept} (connects to: ${branch.related.join(', ')})`
          ).join('\n') + 
          `\n\n💡 How to Build:\n1. Write "${data.centralIdea}" in center\n2. Add branches for each concept\n3. Connect related ideas\n4. Add examples or details`;
  }

  function saveText(text) {
      const note = {
          text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
          url: window.location.href,
          title: document.title.substring(0, 50),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          date: new Date().toLocaleDateString()
      };
      
      // Save to localStorage
      try {
          let notes = JSON.parse(localStorage.getItem('clarityNotes') || '[]');
          notes.unshift(note);
          if (notes.length > 50) notes = notes.slice(0, 50);
          localStorage.setItem('clarityNotes', JSON.stringify(notes));
          
          showModal('📚 Note Saved', 
              `✅ Successfully saved!\n\n` +
              `📝 "${note.text}"\n\n` +
              `📅 ${note.date} ${note.time}\n` +
              `📌 ${note.title}\n\n` +
              `💡 Notes are saved in your browser's local storage.`
          );
      } catch (error) {
          showModal('❌ Save Failed', 'Could not save note. Local storage might be full.');
      }
  }

  function highlightImportant(text) {
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
      const important = sentences.length > 2 ? [sentences[0], sentences[sentences.length - 2]] : sentences;
      
      let highlighted = text;
      important.forEach(sentence => {
          const cleanSentence = sentence.trim();
          if (cleanSentence) {
              highlighted = highlighted.replace(cleanSentence, 
                  `<mark style="background: linear-gradient(120deg, #a8edea 0%, #fed6e3 100%); padding: 2px 4px; border-radius: 4px;">${cleanSentence}</mark>`
              );
          }
      });
      
      return `<div style="font-size: 15px; line-height: 1.6;">${highlighted}</div>
      <div style="margin-top: 15px; padding: 10px; background: #f8f9fa; border-radius: 8px;">
          <strong>🎯 Focus Mode Active</strong><br>
          • Highlighted sentences are key points<br>
          • Read these first for main ideas<br>
          • Rest provides context and details<br>
          • Click anywhere to exit
      </div>`;
  }

  function generateDebate(text) {
      const mainIdea = text.split(/[.!?]+/)[0]?.substring(0, 60) + '...' || 'The text';
      const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
      const uniqueWords = [...new Set(words)].slice(0, 3);
      
      let result = `💬 Debate Analysis\n\n`;
      result += `📝 Topic: "${mainIdea}"\n\n`;
      result += `✅ Supporting Arguments:\n`;
      result += `• Presents valid points about ${uniqueWords[0] || 'the topic'}\n`;
      result += `• Evidence can support this position\n`;
      result += `• Practical applications exist\n\n`;
      result += `❌ Counter Arguments:\n`;
      result += `• Consider alternative perspectives\n`;
      result += `• Check for ${uniqueWords[1] || 'potential'} bias\n`;
      result += `• Limitations in ${uniqueWords[2] || 'certain'} areas\n\n`;
      result += `❓ Discussion Questions:\n`;
      result += `1. What if the opposite is true?\n`;
      result += `2. What's the strongest evidence?\n`;
      result += `3. Who benefits from this view?\n`;
      result += `4. Are there recent counter-studies?`;
      
      return result;
  }

  // ========== MODAL FUNCTIONS ==========
  function showModal(title, content) {
      // Remove existing modals
      document.querySelectorAll('.clarity-overlay, .clarity-modal').forEach(el => {
          if (el.parentNode) el.parentNode.removeChild(el);
      });
      
      // Create overlay
      const overlay = document.createElement('div');
      overlay.className = 'clarity-overlay';
      
      // Create modal
      const modal = document.createElement('div');
      modal.className = 'clarity-modal';
      
      modal.innerHTML = `
          <div class="clarity-modal-header">
              <h3 class="clarity-modal-title">${title}</h3>
              <button class="clarity-modal-close">×</button>
          </div>
          <div class="clarity-modal-content">${content}</div>
          <div class="clarity-modal-footer">
              <button class="clarity-modal-btn secondary" id="modal-close">Close</button>
              <button class="clarity-modal-btn primary" id="modal-copy">Copy Text</button>
          </div>
      `;
      
      document.body.appendChild(overlay);
      document.body.appendChild(modal);
      
      // Close function
      const closeModal = () => {
          if (overlay.parentNode) document.body.removeChild(overlay);
          if (modal.parentNode) document.body.removeChild(modal);
          document.removeEventListener('keydown', escapeHandler);
      };
      
      // Close button
      modal.querySelector('.clarity-modal-close').addEventListener('click', closeModal);
      
      // Footer buttons
      document.getElementById('modal-close').addEventListener('click', closeModal);
      
      document.getElementById('modal-copy').addEventListener('click', () => {
          const text = modal.querySelector('.clarity-modal-content').textContent;
          navigator.clipboard.writeText(text).then(() => {
              // Show notification
              const notice = document.createElement('div');
              notice.textContent = '📋 Copied to clipboard!';
              notice.style.cssText = `
                  position: fixed;
                  bottom: 20px;
                  right: 20px;
                  background: #4CAF50;
                  color: white;
                  padding: 10px 20px;
                  border-radius: 6px;
                  z-index: 2147483647;
                  font-family: sans-serif;
                  font-size: 14px;
                  animation: fadeInOut 2s ease;
              `;
              
              // Add animation style
              const style = document.createElement('style');
              style.textContent = `
                  @keyframes fadeInOut {
                      0% { opacity: 0; transform: translateY(10px); }
                      15% { opacity: 1; transform: translateY(0); }
                      85% { opacity: 1; transform: translateY(0); }
                      100% { opacity: 0; transform: translateY(-10px); }
                  }
              `;
              document.head.appendChild(style);
              
              document.body.appendChild(notice);
              setTimeout(() => {
                  if (notice.parentNode) notice.parentNode.removeChild(notice);
                  if (style.parentNode) style.parentNode.removeChild(style);
              }, 2000);
          });
      });
      
      // Close on overlay click
      overlay.addEventListener('click', (e) => {
          if (e.target === overlay) {
              closeModal();
          }
      });
      
      // Close on Escape key
      const escapeHandler = (e) => {
          if (e.key === 'Escape') closeModal();
      };
      document.addEventListener('keydown', escapeHandler);
  }

  // ========== INITIALIZATION ==========
  function init() {
      try {
          initEventListeners();
          initAPI();
          console.log('✅ Clarity Lens initialized successfully');
          console.log('📝 Select text on any page to see the toolbar');
          
          // For debugging, expose showToolbar to window
          window.showToolbar = function(text, x, y) {
              showToolbar(text || 'This is a test text to show the toolbar is working! Select some real text on the page to see it in action.', 
                         x || 100, y || 100);
          };
          
          // Also expose other useful functions for debugging
          window.clarityLens = {
              showToolbar: showToolbar,
              removeToolbar: removeToolbar,
              showModal: showModal,
              api: api
          };
          
      } catch (error) {
          console.error('❌ Initialization failed:', error);
      }
  }

  // Start the extension when DOM is ready
  if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
  } else {
      init();
  }
})();
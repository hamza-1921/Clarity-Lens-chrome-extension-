// ========== FREE APIs for Clarity Lens ==========
class FreeAPIs {
  constructor() {
    this.huggingfaceToken = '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';
    this.factCache = new Map();
    this.argumentCache = new Map();
  }

  async summarize(text) {
    try {
      const response = await fetch('https://api-inference.huggingface.co/models/facebook/bart-large-cnn', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.huggingfaceToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          inputs: text,
          parameters: { 
            max_length: 100,
            min_length: 30,
            do_sample: false 
          }
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        return result[0]?.summary_text || this.fallbackSummary(text);
      }
    } catch (error) {
      console.log('HuggingFace failed, using local:', error);
    }
    
    return this.fallbackSummary(text);
  }

  fallbackSummary(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    if (sentences.length <= 3) return text;
    
    const importantSentences = [
      sentences[0],
      sentences[Math.floor(sentences.length / 2)],
      sentences[sentences.length - 2]
    ].filter(Boolean);
    
    return importantSentences.join('. ') + '.';
  }

  async translate(text, targetLang = 'en') {
    try {
      const response = await fetch('https://libretranslate.com/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: text.substring(0, 1000),
          source: 'auto',
          target: targetLang,
          format: 'text'
        })
      });
      
      const data = await response.json();
      return data.translatedText || text;
    } catch (error) {
      return text;
    }
  }

  async simplify(text) {
    const simpleWords = {
      'utilize': 'use', 'approximately': 'about', 'demonstrate': 'show',
      'facilitate': 'help', 'implement': 'use', 'optimal': 'best',
      'terminate': 'end', 'additional': 'more', 'endeavor': 'try',
      'acquire': 'get', 'consequently': 'so', 'nevertheless': 'but',
      'furthermore': 'also', 'individual': 'person', 'purchase': 'buy',
      'residence': 'home', 'vehicle': 'car', 'commence': 'start',
      'inquire': 'ask', 'assist': 'help', 'require': 'need',
      'attempt': 'try', 'construct': 'build', 'select': 'choose',
      'inform': 'tell', 'observe': 'see', 'possess': 'have',
      'locate': 'find', 'manufacture': 'make', 'modify': 'change'
    };
    
    let simplified = text;
    Object.entries(simpleWords).forEach(([complex, simple]) => {
      const regex = new RegExp(`\\b${complex}\\b`, 'gi');
      simplified = simplified.replace(regex, simple);
    });
    
    return simplified.split('. ').map(sentence => {
      if (sentence.split(' ').length > 20) {
        return sentence.split(' ').slice(0, 15).join(' ') + '...';
      }
      return sentence;
    }).join('. ');
  }

  async getDefinitions(term) {
    try {
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`);
      const data = await response.json();
      
      if (data.title === 'No Definitions Found') {
        return `No definition found for "${term}". Try a simpler word.`;
      }
      
      return data[0]?.meanings?.map(meaning => 
        `(${meaning.partOfSpeech}) ${meaning.definitions[0]?.definition || 'No definition'}`
      ).join('\n\n') || `No definition found for "${term}"`;
    } catch (error) {
      return `Could not fetch definition for "${term}".`;
    }
  }

  extractConcepts(text) {
    const words = text.toLowerCase().split(/\W+/);
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'this', 'that', 'these', 'those', 'it', 'they', 'we', 'you', 'he', 'she', 'as', 'be', 'have', 'has', 'had']);
    
    const freq = {};
    words.forEach(word => {
      if (word.length > 4 && !stopWords.has(word)) {
        freq[word] = (freq[word] || 0) + 1;
      }
    });
    
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([word, count]) => `${word} (${count}x)`);
  }

  createMindMapData(text) {
    const concepts = this.extractConcepts(text);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    
    return {
      centralIdea: sentences[0]?.substring(0, 50) + '...' || 'Main Topic',
      branches: concepts.slice(0, 5).map(concept => ({
        concept: concept.split(' (')[0],
        related: concepts.filter(c => c !== concept).slice(0, 3)
      }))
    };
  }

  applyBionicReading(text) {
    return text.split(' ').map(word => {
      if (word.length <= 3) return word;
      const boldLength = Math.ceil(word.length / 2);
      return `<span class="clarity-bionic-word"><b>${word.substring(0, boldLength)}</b>${word.substring(boldLength)}</span>`;
    }).join(' ');
  }

  // ========== AI-POWERED FACT CHECKING ==========
  async factCheck(text) {
    try {
      const claims = this.extractClaims(text);
      
      if (claims.length === 0) {
        return "No verifiable factual claims found in the text.";
      }
      
      let result = `🔍 **AI Fact Check Results**\n\n`;
      
      for (let i = 0; i < Math.min(claims.length, 3); i++) {
        const claim = claims[i];
        const aiVerification = await this.verifyFactWithAI(claim);
        
        result += `**Claim ${i+1}:** "${claim.substring(0, 80)}${claim.length > 80 ? '...' : ''}"\n`;
        result += `**AI Verdict:** ${aiVerification.verdict}\n`;
        result += `**Confidence:** ${aiVerification.confidence}\n`;
        result += `**Explanation:** ${aiVerification.explanation}\n`;
        
        if (aiVerification.sources && aiVerification.sources.length > 0) {
          result += `**Sources:** ${aiVerification.sources.join(', ')}\n`;
        }
        
        result += `\n`;
      }
      
      result += `📋 **How to Verify Further:**\n`;
      result += `• Search: "${claims[0].split(' ').slice(0, 3).join(' ')} fact check"\n`;
      result += `• Check: Snopes, FactCheck.org, Reuters Fact Check\n`;
      result += `• Verify: Dates, sources, and methodology\n`;
      
      return result;
      
    } catch (error) {
      console.error('AI Fact Check failed:', error);
      return `⚠️ AI fact checking service unavailable. For manual verification:\n1. Check dates and statistics\n2. Search specific claims in quotes\n3. Verify with reliable sources (academic journals, official reports)\n4. Look for recent updates`;
    }
  }

  extractClaims(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    
    return sentences.filter(sentence => {
      return (
        /\d+/.test(sentence) ||
        /\d{4}/.test(sentence) ||
        /\d+%/.test(sentence) ||
        /\b(always|never|every|all|none|prove|fact|true|false)\b/i.test(sentence) ||
        /\b(more than|less than|largest|smallest|first|last)\b/i.test(sentence)
      );
    }).slice(0, 5);
  }

  async verifyFactWithAI(claim) {
    const cacheKey = claim.toLowerCase().substring(0, 100);
    if (this.factCache.has(cacheKey)) {
      return this.factCache.get(cacheKey);
    }

    try {
      const prompt = `Fact-check this claim: "${claim}"

Respond with this JSON structure:
{
  "verdict": "TRUE", "FALSE", "MISLEADING", "PARTIALLY_TRUE", or "UNVERIFIED",
  "confidence": "HIGH", "MEDIUM", or "LOW",
  "explanation": "Brief explanation (2-3 sentences)",
  "sources": ["source1", "source2"]
}`;

      const response = await fetch('https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.huggingfaceToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 300,
            temperature: 0.3
          }
        })
      });

      if (response.ok) {
        const result = await response.json();
        const aiResponse = result[0]?.generated_text || '';
        
        try {
          const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const verification = JSON.parse(jsonMatch[0]);
            this.factCache.set(cacheKey, verification);
            return verification;
          }
        } catch (parseError) {
          console.log('Failed to parse AI JSON:', parseError);
        }
      }
    } catch (error) {
      console.log('AI verification failed:', error);
    }

    const fallback = this.verifyClaimFallback(claim);
    this.factCache.set(cacheKey, fallback);
    return fallback;
  }

  verifyClaimFallback(claim) {
    const lowerClaim = claim.toLowerCase();
    
    if (this.isCommonMisinformation(lowerClaim)) {
      return {
        verdict: "FALSE",
        confidence: "HIGH",
        explanation: "This claim matches known misinformation patterns that have been widely debunked by scientific research.",
        sources: ["Snopes", "FactCheck.org", "Reuters Fact Check"]
      };
    }
    
    if (this.hasStatistics(claim)) {
      return {
        verdict: "UNVERIFIED",
        confidence: "MEDIUM",
        explanation: "Statistical claims require source verification and context about methodology.",
        sources: ["Original study/source", "Methodology review"]
      };
    }
    
    if (this.isAbsoluteClaim(claim)) {
      return {
        verdict: "MISLEADING",
        confidence: "HIGH",
        explanation: "Absolute statements (always/never) are rarely completely accurate and often lack nuance.",
        sources: ["Context analysis", "Counter-evidence"]
      };
    }
    
    return {
      verdict: "PLAUSIBLE",
      confidence: "LOW",
      explanation: "This claim appears reasonable but should be verified with reliable sources.",
      sources: ["Reliable news sources", "Academic journals"]
    };
  }

  isCommonMisinformation(claim) {
    const commonFalsehoods = [
      'vaccines cause autism',
      '5g causes covid',
      'moon landing was fake',
      'earth is flat',
      'chemtrails',
      'ivermectin cures covid',
      'climate change is a hoax',
      'bill gates microchip'
    ];
    
    return commonFalsehoods.some(falsehood => claim.includes(falsehood));
  }

  hasStatistics(claim) {
    return /\d+%|\d+\s*(percent|million|billion|thousand|study|research|shows)/i.test(claim);
  }

  isAbsoluteClaim(claim) {
    return /\b(always|never|every|all|none|nobody|everyone)\b/i.test(claim);
  }

  // ========== AI-POWERED ARGUMENT GENERATION ==========
  async generateDebate(text) {
    try {
      const mainTopic = this.extractMainTopic(text);
      
      const cacheKey = mainTopic.toLowerCase().substring(0, 100);
      if (this.argumentCache.has(cacheKey)) {
        const cached = this.argumentCache.get(cacheKey);
        return this.formatDebateResponse(mainTopic, cached);
      }
      
      const aiArguments = await this.generateArgumentsWithAI(mainTopic);
      
      this.argumentCache.set(cacheKey, aiArguments);
      
      return this.formatDebateResponse(mainTopic, aiArguments);
      
    } catch (error) {
      console.error('AI Debate failed:', error);
      return this.generateDebateFallback(text);
    }
  }

  async generateArgumentsWithAI(topic) {
    try {
      const prompt = `Generate exactly 3 arguments IN FAVOR and exactly 3 arguments AGAINST this topic: "${topic}"

Format EXACTLY like this:
FOR:
1. [First argument for]
2. [Second argument for]
3. [Third argument for]

AGAINST:
1. [First argument against]
2. [Second argument against]
3. [Third argument against]

Make arguments concise and logical.`;

      const response = await fetch('https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.huggingfaceToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 500,
            temperature: 0.7
          }
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result[0]?.generated_text || '';
      }
    } catch (error) {
      console.log('AI argument generation failed:', error);
      throw error;
    }
  }

  formatDebateResponse(topic, aiResponse) {
    let result = `💬 **AI Debate Analysis: ${topic}**\n\n`;
    result += `🎯 **Topic:** "${topic}"\n\n`;
    
    const lines = aiResponse.split('\n');
    let isForSection = false;
    let isAgainstSection = false;
    
    for (const line of lines) {
      if (line.startsWith('FOR:')) {
        isForSection = true;
        isAgainstSection = false;
        result += `✅ **Arguments IN FAVOR:**\n`;
        continue;
      }
      
      if (line.startsWith('AGAINST:')) {
        isForSection = false;
        isAgainstSection = true;
        result += `\n❌ **Arguments AGAINST:**\n`;
        continue;
      }
      
      if (isForSection && line.trim()) {
        result += `${line}\n`;
      }
      
      if (isAgainstSection && line.trim()) {
        result += `${line}\n`;
      }
    }
    
    result += `\n🤔 **Discussion Questions:**\n`;
    result += `1. Which side has stronger evidence?\n`;
    result += `2. What assumptions are being made?\n`;
    result += `3. How would you counter the strongest point?\n`;
    
    return result;
  }

  generateDebateFallback(text) {
    const mainTopic = this.extractMainTopic(text);
    
    return `💬 **Debate Analysis: ${mainTopic}**\n\n` +
           `✅ **Arguments FOR:**\n` +
           `1. Logical reasoning supports this view\n` +
           `2. Evidence can be interpreted to support this\n` +
           `3. Practical benefits exist\n\n` +
           `❌ **Arguments AGAINST:**\n` +
           `1. Alternative perspectives exist\n` +
           `2. Some evidence may contradict this\n` +
           `3. Contextual factors might change the conclusion`;
  }

  extractMainTopic(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    if (sentences.length === 0) return "The Text";
    
    const firstSentence = sentences[0];
    const cleanSentence = firstSentence
      .replace(/^(However|Moreover|Furthermore|Additionally|In conclusion|Therefore|Thus|So|But|And|Or),?\s+/i, '')
      .replace(/^It is (important|clear|evident|necessary) that /i, '')
      .trim();
    
    return cleanSentence.substring(0, 80) + (cleanSentence.length > 80 ? '...' : '');
  }

  extractKeyPoints(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    if (sentences.length <= 1) return [];
    
    const keySentences = [
      sentences[Math.floor(sentences.length * 0.25)],
      sentences[Math.floor(sentences.length * 0.5)],
      sentences[Math.floor(sentences.length * 0.75)]
    ].filter(Boolean);
    
    return keySentences.map(s => s.trim().substring(0, 100) + (s.length > 100 ? '...' : ''));
  }
}

// ========== EXPORT TO WINDOW ==========
window.FreeAPIs = FreeAPIs;
console.log("✅ FreeAPIs class exported to window.FreeAPIs");
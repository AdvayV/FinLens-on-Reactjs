import { useEffect, useState, useRef } from 'react';
import { getTransactions } from '../services/transactionService';
import { computeDisciplineScore, summarizeTransactions, BUDGETS } from '../utils/finance';

/**
 * ============================================================================
 * D3.JS INFLUENCE MODULE - HOW IT WORKS IN REAL LIFE
 * ============================================================================
 * 
 * The D3.js Influence Map (in InfluencePage.jsx) creates an interactive force-
 * directed graph that visualizes spending behavior patterns. Here's how it works:
 * 
 * 1. DATA COLLECTION:
 *    - Fetches all transactions from the database
 *    - Summarizes spending by category (Food, Shopping, Travel, etc.)
 *    - Calculates the ratio of each category to total expenses
 * 
 * 2. GRAPH STRUCTURE:
 *    - CORE NODE: "User Spending" - the central hub representing you
 *    - CATEGORY NODES: Each spending category becomes a node
 *      - Size is proportional to spending amount
 *      - Larger nodes = higher spending categories
 *    - EXTERNAL INFLUENCE NODES: Behavioral factors
 *      - "Lifestyle Inflation" - spending increases with income
 *      - "Social Triggers" - peer pressure and social events
 *      - "Seasonal Effect" - holiday and festival spending spikes
 * 
 * 3. LINKS (CONNECTIONS):
 *    - Links connect nodes with varying thickness
 *    - Thicker links = stronger influence/spending relationship
 *    - Link values are calculated from spending ratios
 * 
 * 4. D3.JS FORCE SIMULATION:
 *    - forceLink(): Connects nodes like springs
 *    - forceManyBody(): Nodes repel each other (prevents overlap)
 *    - forceCenter(): Keeps graph centered in view
 *    - The simulation runs continuously, updating node positions
 * 
 * 5. INTERACTIVITY:
 *    - Drag nodes: d3.drag() allows repositioning
 *    - Zoom/Pan: d3.zoom() enables exploration
 *    - Click: Shows detailed metrics for selected node
 * 
 * 6. INSIGHTS EXTRACTION (used by AI Advisor):
 *    - Top spending categories and their percentages
 *    - Strongest influence links
 *    - External factors affecting spending behavior
 * 
 * This data is passed to the AI Advisor for personalized recommendations.
 * ============================================================================
 */

// Precoded AI responses based on financial data
const generateBudgetAdvice = (snapshot) => {
  const { income, expense, saveRatio, score } = snapshot;
  const savings = income - expense;
  const expenseRatio = income > 0 ? ((expense / income) * 100).toFixed(1) : 0;
  
  if (saveRatio >= 0.3) {
    return `Great job! You're saving ${(saveRatio * 100).toFixed(0)}% of your income (₹${Math.round(savings).toLocaleString('en-IN')}/month). To optimize further:\n\n✅ Consider investing 60% of savings in mutual funds\n✅ Keep 3-6 months expenses as emergency fund\n✅ Look into tax-saving instruments like ELSS`;
  } else if (saveRatio >= 0.1) {
    return `You're saving ${(saveRatio * 100).toFixed(0)}% of your income. Here's how to improve:\n\n📊 Current: ₹${Math.round(expense).toLocaleString('en-IN')} expenses (${expenseRatio}% of income)\n\n💡 Tips:\n• Use the 50/30/20 rule: 50% needs, 30% wants, 20% savings\n• Track small daily expenses - they add up!\n• Set up automatic transfers to savings on payday`;
  } else {
    return `⚠️ Alert: You're currently spending ${expenseRatio}% of your income.\n\n🎯 Immediate Actions:\n1. List all subscriptions and cancel unused ones\n2. Reduce dining out by 50%\n3. Look for cheaper alternatives for regular expenses\n4. Set a strict weekly spending limit\n\nGoal: Aim to save at least ₹${Math.round(income * 0.1).toLocaleString('en-IN')}/month`;
  }
};

const generateSavingsGoal = (snapshot) => {
  const { income, expense, score } = snapshot;
  const currentSavings = income - expense;
  const idealSavings = income * 0.2;
  const emergencyFund = expense * 6;
  
  return `📈 **Personalized Savings Plan**\n\nCurrent Monthly Savings: ₹${Math.round(currentSavings).toLocaleString('en-IN')}\nRecommended Savings: ₹${Math.round(idealSavings).toLocaleString('en-IN')} (20% of income)\n\n🎯 **Goals to Set:**\n\n1. **Emergency Fund** (Priority: HIGH)\n   Target: ₹${Math.round(emergencyFund).toLocaleString('en-IN')} (6 months expenses)\n   Timeline: ${currentSavings > 0 ? Math.ceil(emergencyFund / currentSavings) : '∞'} months\n\n2. **Short-term Goals** (1-2 years)\n   • Vacation fund: ₹50,000\n   • Gadget upgrade: ₹30,000\n\n3. **Long-term Goals** (5+ years)\n   • Down payment for house: ₹5,00,000\n   • Retirement corpus: Start SIP of ₹${Math.round(income * 0.1).toLocaleString('en-IN')}/month`;
};

const generateSpendingAnalysis = (snapshot) => {
  const { income, expense, score } = snapshot;
  const categories = [
    { name: 'Rent/Housing', percent: 30, ideal: 30 },
    { name: 'Food & Groceries', percent: 20, ideal: 15 },
    { name: 'Transportation', percent: 10, ideal: 10 },
    { name: 'Utilities', percent: 8, ideal: 8 },
    { name: 'Entertainment', percent: 12, ideal: 10 },
    { name: 'Shopping', percent: 15, ideal: 7 },
    { name: 'Others', percent: 5, ideal: 10 },
  ];
  
  const analysis = categories.map(cat => {
    const status = cat.percent <= cat.ideal ? '✅' : '⚠️';
    const diff = cat.percent - cat.ideal;
    return `${status} **${cat.name}**: ${cat.percent}% ${diff > 0 ? `(${diff}% over ideal)` : '(on track)'}`;
  }).join('\n');
  
  return `📊 **Spending Analysis**\n\nTotal Expenses: ₹${Math.round(expense).toLocaleString('en-IN')}\nFinancial Discipline Score: ${Math.round(score)}/100\n\n**Category Breakdown:**\n${analysis}\n\n💡 **Recommendations:**\n• Reduce shopping by ₹${Math.round(expense * 0.08).toLocaleString('en-IN')}/month\n• Entertainment budget can be trimmed\n• Consider meal prepping to reduce food costs`;
};

// NEW: Generate insights from D3.js Influence Map data
const generateInfluenceInsights = (snapshot, influenceData) => {
  const { catSpend, months } = influenceData;
  const totalExpense = snapshot.expense || 1;
  
  // Sort categories by spending
  const sortedCategories = Object.entries(catSpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  
  const topCategory = sortedCategories[0];
  const secondCategory = sortedCategories[1];
  const thirdCategory = sortedCategories[2];
  
  // Calculate influence percentages (same as D3.js graph)
  const categoryInsights = sortedCategories.map(([cat, amount]) => {
    const ratio = ((amount / totalExpense) * 100).toFixed(1);
    const monthlyAvg = Math.round(amount / Math.max(months, 1));
    const budget = BUDGETS[cat] || 5000;
    const overBudget = monthlyAvg > budget;
    return { cat, amount, ratio, monthlyAvg, budget, overBudget };
  });

  // Determine primary influence factors (mirrors D3 external nodes)
  let lifestyleInfluence = '';
  let socialInfluence = '';
  let seasonalInfluence = '';

  if (topCategory) {
    const topRatio = (topCategory[1] / totalExpense) * 100;
    if (topRatio > 25) {
      lifestyleInfluence = `🔴 HIGH: ${topCategory[0]} takes ${topRatio.toFixed(0)}% of spending`;
    } else if (topRatio > 15) {
      lifestyleInfluence = `🟡 MODERATE: ${topCategory[0]} at ${topRatio.toFixed(0)}%`;
    } else {
      lifestyleInfluence = `🟢 LOW: Well-distributed spending`;
    }
  }

  if (catSpend['Food & Dining'] || catSpend['Entertainment']) {
    const socialSpend = (catSpend['Food & Dining'] || 0) + (catSpend['Entertainment'] || 0);
    const socialRatio = (socialSpend / totalExpense) * 100;
    socialInfluence = socialRatio > 20 
      ? `🔴 HIGH: Social spending is ${socialRatio.toFixed(0)}% of total`
      : `🟢 CONTROLLED: Social spending at ${socialRatio.toFixed(0)}%`;
  }

  if (catSpend['Shopping'] || catSpend['Travel']) {
    const seasonalSpend = (catSpend['Shopping'] || 0) + (catSpend['Travel'] || 0);
    const seasonalRatio = (seasonalSpend / totalExpense) * 100;
    seasonalInfluence = seasonalRatio > 25
      ? `🔴 HIGH: Seasonal categories at ${seasonalRatio.toFixed(0)}%`
      : `🟢 NORMAL: Seasonal spending at ${seasonalRatio.toFixed(0)}%`;
  }

  // Build the response
  const categoryBreakdown = categoryInsights.map(c => 
    `${c.overBudget ? '⚠️' : '✅'} **${c.cat}**: ₹${c.monthlyAvg.toLocaleString('en-IN')}/month (${c.ratio}%)`
  ).join('\n');

  return `🗺️ **Influence Map Analysis**

Based on your D3.js spending network visualization:

**📊 Top Spending Categories:**
${categoryBreakdown}

**🔗 Influence Factors (from Graph):**

📈 **Lifestyle Inflation**
${lifestyleInfluence}
_As income rises, spending in top categories tends to increase proportionally._

👥 **Social Triggers**  
${socialInfluence}
_Dining out, entertainment, and social events drive unplanned spending._

🎉 **Seasonal Effects**
${seasonalInfluence}
_Shopping and travel spike during holidays and festivals._

**💡 Actionable Insights:**
${topCategory && (topCategory[1] / totalExpense) > 0.2 
  ? `• Reduce ${topCategory[0]} spending by 15% to save ₹${Math.round(topCategory[1] * 0.15 / Math.max(months, 1)).toLocaleString('en-IN')}/month`
  : '• Your top categories are well-balanced'}
• Set spending alerts for categories exceeding budget
• Review the Influence Map weekly to track patterns`;
};

export default function AdvisorPage() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! 👋 I\'m your AI Financial Advisor. Ask me anything about your finances or use the quick actions below!' },
  ]);
  const [snapshot, setSnapshot] = useState({ income: 0, expense: 0, saveRatio: 0, score: 0 });
  const [influenceData, setInfluenceData] = useState({ catSpend: {}, months: 1 });
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    (async () => {
      try {
        const txs = await getTransactions();
        const agg = summarizeTransactions(txs);
        const score = computeDisciplineScore(agg);
        
        // Calculate monthly values for proper display
        const months = agg.months || 1;
        const monthlyIncome = agg.income / months;
        const monthlyExpense = agg.expense / months;
        
        setSnapshot({
          income: monthlyIncome,
          expense: monthlyExpense,
          saveRatio: score.saveRatio / 100, // Convert from percentage to decimal
          score: score.score,
        });
        
        // Store influence data for D3.js insights
        setInfluenceData({
          catSpend: agg.catSpend,
          months: months,
        });
      } catch {
        // keep defaults
      }
    })();
  }, []);

  const simulateTyping = async (response, userMessage) => {
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsTyping(true);
    
    // Simulate AI thinking delay
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 700));
    
    setIsTyping(false);
    setMessages(prev => [...prev, { role: 'assistant', text: response }]);
  };

  const handleQuickAction = async (action) => {
    let response;
    let userMessage;
    
    switch (action) {
      case 'budget':
        userMessage = '💰 Give me budget advice';
        response = generateBudgetAdvice(snapshot);
        break;
      case 'savings':
        userMessage = '🎯 Help me set savings goals';
        response = generateSavingsGoal(snapshot);
        break;
      case 'spending':
        userMessage = '📊 Analyze my spending';
        response = generateSpendingAnalysis(snapshot);
        break;
      case 'influence':
        userMessage = '🗺️ Analyze my influence map';
        response = generateInfluenceInsights(snapshot, influenceData);
        break;
      default:
        return;
    }
    
    await simulateTyping(response, userMessage);
  };

  const send = async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    
    // Generic responses for custom questions
    const genericResponses = [
      `Based on your financial profile (Score: ${Math.round(snapshot.score)}/100), I recommend focusing on building an emergency fund first. Your current income of ₹${Math.round(snapshot.income).toLocaleString('en-IN')} can support savings of ₹${Math.round((snapshot.income - snapshot.expense) * 0.5).toLocaleString('en-IN')}/month for this purpose.`,
      `Looking at your expenses of ₹${Math.round(snapshot.expense).toLocaleString('en-IN')}/month, I'd suggest reviewing subscriptions and recurring charges. Many people save 10-15% just by auditing these regularly.`,
      `Great question! With a save ratio of ${(snapshot.saveRatio * 100).toFixed(0)}%, you're ${snapshot.saveRatio >= 0.2 ? 'doing well' : 'below the recommended 20%'}. Consider automating your savings to make it effortless.`,
    ];
    
    const randomResponse = genericResponses[Math.floor(Math.random() * genericResponses.length)];
    await simulateTyping(randomResponse, text);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <section className="advisor-page">
      <h2 className="page-title">AI Financial Advisor</h2>
      
      {/* Stats Cards */}
      <div className="advisor-stats">
        <div className="advisor-stat-card">
          <div className="advisor-stat-icon income">💵</div>
          <div className="advisor-stat-info">
            <span className="advisor-stat-label">Monthly Income</span>
            <span className="advisor-stat-value">₹{Math.round(snapshot.income).toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className="advisor-stat-card">
          <div className="advisor-stat-icon expense">💸</div>
          <div className="advisor-stat-info">
            <span className="advisor-stat-label">Monthly Expense</span>
            <span className="advisor-stat-value">₹{Math.round(snapshot.expense).toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className="advisor-stat-card">
          <div className="advisor-stat-icon score">⭐</div>
          <div className="advisor-stat-info">
            <span className="advisor-stat-label">Financial Score</span>
            <span className="advisor-stat-value">{Math.round(snapshot.score)}/100</span>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="chat-container">
        <div className="chat-header">
          <div className="chat-avatar">🤖</div>
          <div className="chat-header-info">
            <span className="chat-title">FinLens AI</span>
            <span className="chat-status">
              <span className="status-dot"></span>
              {isTyping ? 'Typing...' : 'Online'}
            </span>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((m, idx) => (
            <div key={idx} className={`chat-message ${m.role}`}>
              <div className="message-avatar">
                {m.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="message-content">
                <div className="message-bubble">
                  {m.text.split('\n').map((line, i) => (
                    <p key={i} style={{ margin: line === '' ? '8px 0' : '4px 0' }}>
                      {line.startsWith('**') && line.endsWith('**') 
                        ? <strong>{line.slice(2, -2)}</strong>
                        : line.replace(/\*\*(.*?)\*\*/g, (_, text) => text)}
                    </p>
                  ))}
                </div>
                <span className="message-time">
                  {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="chat-message assistant">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="message-bubble typing">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <span className="quick-actions-label">Quick Actions:</span>
          <button 
            className="quick-action-btn budget" 
            onClick={() => handleQuickAction('budget')}
            disabled={isTyping}
          >
            💰 Budget Advice
          </button>
          <button 
            className="quick-action-btn savings" 
            onClick={() => handleQuickAction('savings')}
            disabled={isTyping}
          >
            🎯 Savings Goals
          </button>
          <button 
            className="quick-action-btn spending" 
            onClick={() => handleQuickAction('spending')}
            disabled={isTyping}
          >
            📊 Spending Analysis
          </button>
          <button 
            className="quick-action-btn influence" 
            onClick={() => handleQuickAction('influence')}
            disabled={isTyping}
          >
            🗺️ Influence Map
          </button>
        </div>

        {/* Input Area */}
        <div className="chat-input-area">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your financial question..."
            disabled={isTyping}
            className="chat-input"
          />
          <button 
            className="send-btn" 
            onClick={send}
            disabled={isTyping || !input.trim()}
          >
            <span className="send-icon">➤</span>
          </button>
        </div>
      </div>
    </section>
  );
}

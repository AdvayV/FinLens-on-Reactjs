import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { getTransactions } from '../services/transactionService';
import { summarizeTransactions } from '../utils/finance';

/**
 * ============================================================================
 * D3.JS FORCE-DIRECTED GRAPH - INFLUENCE MAP
 * ============================================================================
 * 
 * This module uses D3.js to create an interactive network visualization
 * showing how different factors influence user spending behavior.
 * 
 * HOW IT WORKS:
 * 
 * 1. DATA FLOW:
 *    Transactions → summarizeTransactions() → catSpend object → Graph nodes/links
 * 
 * 2. NODE TYPES:
 *    - CORE: "User Spending" (you) - the central hub
 *    - CATEGORY: Food, Shopping, etc. - sized by spending amount
 *    - EXTERNAL: Lifestyle, Social, Seasonal - behavioral influences
 * 
 * 3. D3.JS COMPONENTS USED:
 *    
 *    d3.forceSimulation() - Physics engine that positions nodes
 *    ├── forceLink()      - Springs connecting nodes
 *    ├── forceManyBody()  - Repulsion between nodes
 *    └── forceCenter()    - Gravity toward center
 *    
 *    d3.zoom()  - Pan and zoom functionality
 *    d3.drag()  - Node dragging with physics
 * 
 * 4. REAL-LIFE APPLICATION:
 *    - Social networks (Facebook friend connections)
 *    - Org charts (company hierarchies)
 *    - Financial flows (money movement between accounts)
 *    - Supply chains (product dependencies)
 * 
 * 5. KEY CONCEPTS:
 *    - Nodes: Data points (circles in the graph)
 *    - Links: Relationships between nodes (lines)
 *    - Force: Physics rules that position elements
 *    - Simulation: Continuous calculation of positions
 * 
 * The AI Advisor reads this same category data to generate insights.
 * ============================================================================
 */

const emojiMap = {
  'Food & Dining': '🍽️',
  Shopping: '🛍️',
  Travel: '✈️',
  Utilities: '⚡',
  Entertainment: '🎬',
  Healthcare: '🏥',
  Education: '📚',
  Other: '📦',
  Salary: '💼',
  Freelance: '🧑‍💻',
};

export default function InfluencePage() {
  const ref = useRef(null);
  const [graph, setGraph] = useState({ nodes: [], links: [] });
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const txs = await getTransactions();
        const agg = summarizeTransactions(txs);
        const totalExpense = agg.expense || 1;
        const categoryEntries = Object.entries(agg.catSpend)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8);

        const catNodes = categoryEntries.map(([cat, amount]) => ({
          id: cat,
          group: 'category',
          size: 12 + Math.round((amount / totalExpense) * 90),
          amount,
          ratio: (amount / totalExpense) * 100,
          emoji: emojiMap[cat] || '💳',
        }));

        const externalNodes = [
          { id: 'Lifestyle Inflation', group: 'external', size: 16, emoji: '📈' },
          { id: 'Social Triggers', group: 'external', size: 14, emoji: '👥' },
          { id: 'Seasonal Effect', group: 'external', size: 14, emoji: '🎉' },
        ];

        const baseNodes = [{ id: 'User Spending', group: 'core', size: 28, emoji: '👤' }];
        const links = catNodes.map((n) => ({
          source: 'User Spending',
          target: n.id,
          value: Math.max(1, Math.round(n.ratio / 4)),
          influence: n.ratio,
        }));

        const extLinks = [];
        if (catNodes[0]) {
          extLinks.push({
            source: 'Lifestyle Inflation',
            target: catNodes[0].id,
            value: 4,
            influence: catNodes[0].ratio * 0.8,
          });
        }
        if (catNodes[1]) {
          extLinks.push({
            source: 'Social Triggers',
            target: catNodes[1].id,
            value: 3,
            influence: catNodes[1].ratio * 0.6,
          });
        }
        if (catNodes[2]) {
          extLinks.push({
            source: 'Seasonal Effect',
            target: catNodes[2].id,
            value: 3,
            influence: catNodes[2].ratio * 0.5,
          });
        }

        setGraph({ nodes: [...baseNodes, ...catNodes, ...externalNodes], links: [...links, ...extLinks] });
        setError('');
      } catch {
        setError('Could not load influence data.');
      }
    })();
  }, []);

  const strongestLinks = useMemo(
    () =>
      [...graph.links]
        .sort((a, b) => (b.influence || 0) - (a.influence || 0))
        .slice(0, 5),
    [graph.links]
  );

  useEffect(() => {
    if (!ref.current || graph.nodes.length === 0) return;
    const container = ref.current;
    const width = 980;
    const height = 560;
    const svg = d3
      .select(container)
      .append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);
    const g = svg.append('g');

    svg.call(
      d3.zoom().scaleExtent([0.45, 3]).on('zoom', (event) => {
        g.attr('transform', event.transform);
      })
    );

    const nodes = graph.nodes.map((n) => ({ ...n }));
    const links = graph.links.map((l) => ({ ...l }));

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d) => d.id)
          .distance((d) => (d.source.id === 'User Spending' || d.source === 'User Spending' ? 130 : 165))
      )
      .force('charge', d3.forceManyBody().strength(-340))
      .force('center', d3.forceCenter(width / 2, height / 2));

    const link = g
      .append('g')
      .attr('stroke-linecap', 'round')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) =>
        d.source.id === 'User Spending' || d.source === 'User Spending' ? '#06b6d4' : '#8b5cf6'
      )
      .attr('stroke-opacity', 0.7)
      .attr('stroke-width', (d) => Math.sqrt(d.value) * 2);

    const node = g
      .append('g')
      .selectAll('g')
      .data(nodes, (d) => d.id)
      .join('g')
      .style('cursor', 'pointer')
      .on('click', (_, d) => setSelected(d))
      .call(
        d3
          .drag()
          .on('start', (event) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            event.subject.fx = event.subject.x;
            event.subject.fy = event.subject.y;
          })
          .on('drag', (event) => {
            event.subject.fx = event.x;
            event.subject.fy = event.y;
          })
          .on('end', (event) => {
            if (!event.active) simulation.alphaTarget(0);
            event.subject.fx = null;
            event.subject.fy = null;
          })
      );

    node
      .append('circle')
      .attr('r', (d) => d.size)
      .attr('fill', (d) => {
        if (d.group === 'core') return '#06b6d4';
        if (d.group === 'external') return '#8b5cf6';
        return '#10b981';
      })
      .attr('stroke', '#1e1b4b')
      .attr('stroke-width', 2.5);
    node.append('text').attr('text-anchor', 'middle').attr('dy', '0.3em').text((d) => d.emoji);
    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => d.size + 14)
      .attr('fill', '#a5f3fc')
      .style('font-size', '11px')
      .style('font-weight', '600')
      .text((d) => d.id);

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);
      node.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
      d3.select(container).selectAll('*').remove();
    };
  }, [graph]);

  return (
    <section>
      <h2 className="page-title">Influence Map</h2>
      <p className="muted" style={{ marginBottom: 20, fontSize: 15 }}>
        Visualize how external factors and spending categories influence your financial behavior
      </p>
      {error ? <p className="error">{error}</p> : null}
      
      <div className="influence-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="stat" style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="stat-title">🗺️ Network Graph</span>
              <span className="badge badge-primary">Interactive</span>
            </div>
            <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>Drag nodes • Scroll to zoom • Click to inspect</p>
            <div ref={ref} style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', borderRadius: 16, overflow: 'hidden' }} />
          </div>
          
          <div className="stat">
            <span className="stat-title">💡 Behavioral Insights</span>
            <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
              <div style={{ padding: 14, background: 'var(--primary-light)', borderRadius: 12, borderLeft: '4px solid var(--primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>📈</span>
                  <strong style={{ color: 'var(--primary)' }}>Lifestyle Inflation</strong>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  As income grows, discretionary spending tends to increase proportionally
                </p>
              </div>
              <div style={{ padding: 14, background: 'var(--accent-light)', borderRadius: 12, borderLeft: '4px solid var(--accent)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>👥</span>
                  <strong style={{ color: 'var(--accent)' }}>Social Triggers</strong>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  Peer influence and social events can drive unplanned expenditures
                </p>
              </div>
              <div style={{ padding: 14, background: 'var(--amber-light)', borderRadius: 12, borderLeft: '4px solid var(--amber)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>🎉</span>
                  <strong style={{ color: 'var(--amber)' }}>Seasonal Effects</strong>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  Holidays and festivals create spikes in shopping and entertainment
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="stat">
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>🔍 Node Details</h3>
            {selected ? (
              <div style={{ animation: 'fadeIn 0.3s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: 'var(--primary-light)', borderRadius: 12, marginBottom: 16 }}>
                  <span style={{ fontSize: 32 }}>{selected.emoji}</span>
                  <div>
                    <strong style={{ fontSize: 18, color: 'var(--text)' }}>{selected.id}</strong>
                    <div className="badge badge-primary" style={{ marginTop: 4 }}>{selected.group}</div>
                  </div>
                </div>
                {typeof selected.amount === 'number' ? (
                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--panel-soft)', borderRadius: 10 }}>
                      <span className="muted">Total Spend</span>
                      <strong style={{ color: 'var(--primary)' }}>₹{Math.round(selected.amount).toLocaleString('en-IN')}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--panel-soft)', borderRadius: 10 }}>
                      <span className="muted">% of Expenses</span>
                      <strong style={{ color: 'var(--accent)' }}>{selected.ratio.toFixed(1)}%</strong>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <div className="progress-bar">
                        <div className="progress-fill progress-primary" style={{ width: `${Math.min(100, selected.ratio * 2)}%` }} />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.5 }}>👆</div>
                <p className="muted">Click any node on the map to inspect detailed influence metrics</p>
              </div>
            )}
          </div>
          
          <div className="stat">
            <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>🔗 Strongest Influence Links</h4>
            {strongestLinks.length === 0 ? (
              <p className="muted" style={{ textAlign: 'center', padding: 20 }}>No influence data available</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {strongestLinks.map((l, idx) => (
                  <div
                    key={`${l.source}-${l.target}-${idx}`}
                    style={{
                      padding: 12,
                      background: 'var(--panel-soft)',
                      borderRadius: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      border: '1px solid var(--border-light)',
                    }}
                  >
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      <strong>{typeof l.source === 'string' ? l.source : l.source.id}</strong>
                      {' → '}
                      <strong>{typeof l.target === 'string' ? l.target : l.target.id}</strong>
                    </span>
                    <span className="badge badge-primary">{(l.influence || 0).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="stat" style={{ background: 'linear-gradient(135deg, var(--primary-light) 0%, var(--accent-light) 100%)', border: '1px solid var(--primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span style={{ fontSize: 24 }}>💭</span>
              <span className="stat-title">Key Takeaway</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              Understanding these influence patterns helps you make conscious spending decisions and build better financial habits over time.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

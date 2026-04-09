/* ═══════════════════════════════════════════════════════════════
   OMNI BHARAT TERMINAL - Bloomberg Style Intelligence Dashboard
   Built with precision. Designed for traders.
   ═══════════════════════════════════════════════════════════════ */

const API_BASE = '/api';
let currentEntity = window.requestedTicker || 'RELIANCE';
let ws = null;

// ═══════════════════════════════════════════════════════════════
// MINIMAL PARTICLE SYSTEM - Bloomberg Style (very subtle)
// ═══════════════════════════════════════════════════════════════

class ParticleField {
    constructor(container) {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.container = container;
        this.particles = [];
        this.mouse = { x: null, y: null, radius: 80 };
        
        // Very subtle - Bloomberg is clean
        this.canvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0.2;';
        container.appendChild(this.canvas);
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
        
        this.init();
        this.animate();
    }
    
    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.init();
    }
    
    init() {
        // Minimal particles - Bloomberg is data-focused
        const particleCount = Math.floor((window.innerWidth * window.innerHeight) / 50000);
        this.particles = [];
        
        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.15,
                vy: (Math.random() - 0.5) * 0.15,
                radius: Math.random() * 1 + 0.3,
                // Bloomberg orange/amber palette
                color: ['#ff8800', '#ffaa33', '#ffcc00', '#ff6600'][Math.floor(Math.random() * 4)],
                alpha: Math.random() * 0.15 + 0.05
            });
        }
    }
    
    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.particles.forEach((p, i) => {
            // Smooth movement
            p.x += p.vx;
            p.y += p.vy;
            
            // Wrap around edges smoothly
            if (p.x < -10) p.x = this.canvas.width + 10;
            if (p.x > this.canvas.width + 10) p.x = -10;
            if (p.y < -10) p.y = this.canvas.height + 10;
            if (p.y > this.canvas.height + 10) p.y = -10;
            
            // Subtle mouse interaction
            if (this.mouse.x) {
                const dx = p.x - this.mouse.x;
                const dy = p.y - this.mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < this.mouse.radius) {
                    const force = (this.mouse.radius - dist) / this.mouse.radius;
                    p.x += dx * force * 0.008;
                    p.y += dy * force * 0.008;
                }
            }
            
            // Draw particle with soft glow
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.globalAlpha = p.alpha;
            this.ctx.fill();
            
            // Subtle connections - only very close particles
            for (let j = i + 1; j < this.particles.length; j++) {
                const p2 = this.particles[j];
                const dx = p.x - p2.x;
                const dy = p.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 60) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(p.x, p.y);
                    this.ctx.lineTo(p2.x, p2.y);
                    this.ctx.strokeStyle = '#ff8800';
                    this.ctx.globalAlpha = (1 - dist / 60) * 0.04;
                    this.ctx.lineWidth = 0.3;
                    this.ctx.stroke();
                }
            }
        });
        
        this.ctx.globalAlpha = 1;
        requestAnimationFrame(() => this.animate());
    }
}

// ═══════════════════════════════════════════════════════════════
// SMOOTH EASING FUNCTIONS
// ═══════════════════════════════════════════════════════════════

const ease = {
    outQuart: t => 1 - Math.pow(1 - t, 4),
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    outBack: t => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
    spring: t => 1 - Math.cos(t * Math.PI * 0.5) * Math.exp(-t * 3)
};

// ═══════════════════════════════════════════════════════════════
// PRELOADER - Smooth & Elegant
// ═══════════════════════════════════════════════════════════════

const preloaderSteps = [
    [12, 'Initializing core systems...'],
    [28, 'Connecting to NSE/BSE feeds...'],
    [44, 'Loading ML sentiment models...'],
    [58, 'Syncing SEBI insider data...'],
    [72, 'Establishing satellite uplink...'],
    [88, 'Calibrating risk models...'],
    [100, 'Ready'],
];

function runPreloader() {
    const preloader = document.getElementById('preloader');
    const fill = document.getElementById('preloader-fill');
    const status = document.getElementById('preloader-status');
    const pct = document.getElementById('preloader-pct');
    const appShell = document.getElementById('app-shell');
    
    let progress = 0;
    let targetProgress = 0;
    let stepIndex = 0;
    
    // Smooth progress animation
    function updateProgress() {
        const diff = targetProgress - progress;
        progress += diff * 0.08; // Smooth interpolation
        
        fill.style.width = progress + '%';
        pct.textContent = Math.floor(progress) + '%';
        
        if (progress < 99.5) {
            requestAnimationFrame(updateProgress);
        }
    }
    
    // Step through loading phases
    const interval = setInterval(() => {
        if (stepIndex < preloaderSteps.length) {
            const [target, message] = preloaderSteps[stepIndex];
            targetProgress = target;
            status.textContent = message;
            stepIndex++;
        }
        
        if (targetProgress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                preloader.classList.add('fade-out');
                setTimeout(() => {
                    preloader.style.display = 'none';
                    appShell.style.display = 'flex';
                    appShell.style.flexDirection = 'column';
                    initApp();
                }, 500);
            }, 300);
        }
    }, 400);
    
    // Start smooth progress animation
    requestAnimationFrame(updateProgress);
}

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════

function initApp() {
    // Init particle field
    const particleContainer = document.getElementById('particles');
    if (particleContainer) {
        new ParticleField(particleContainer);
    }
    
    // Start live clock
    updateClock();
    setInterval(updateClock, 1000);
    
    // Setup features
    setupSearch();
    setupWebSocket();
    setupKeyboardShortcuts();
    animateOnScroll();
    animateBars();
    initGeospatial();
    
    // Entrance animations
    animateEntrance();
}

function updateClock() {
    const el = document.getElementById('time-display');
    if (el) {
        const now = new Date();
        const time = now.toLocaleTimeString('en-IN', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit',
            hour12: false 
        });
        const date = now.toLocaleDateString('en-IN', { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric' 
        });
        el.innerHTML = `<span class="clock-time">${time}</span> IST · ${date}`;
    }
}

function animateEntrance() {
    // Staggered entrance with smooth cubic-bezier easing
    const sections = [
        { sel: '.news-ticker', delay: 0, y: -10 },
        { sel: '.header', delay: 80, y: 0 },
        { sel: '.col-left', delay: 150, y: 20 },
        { sel: '.col-center', delay: 200, y: 20 },
        { sel: '.col-right', delay: 250, y: 20 },
        { sel: '.ai-summary', delay: 350, y: 15 }
    ];
    
    sections.forEach(({ sel, delay, y }) => {
        const el = document.querySelector(sel);
        if (el) {
            el.style.opacity = '0';
            el.style.transform = `translateY(${y}px)`;
            
            setTimeout(() => {
                el.style.transition = 'opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
                el.style.opacity = '1';
                el.style.transform = 'translateY(0)';
            }, delay);
        }
    });
    
    // Animate individual cards with stagger
    const cards = document.querySelectorAll('.intel-card');
    cards.forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(15px)';
        
        setTimeout(() => {
            card.style.transition = 'opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 300 + i * 60);
    });
    
    // Animate score ring
    setTimeout(() => {
        animateScoreRing(87);
    }, 600);
    
    // Animate progress bars
    setTimeout(() => {
        animateBars();
    }, 800);
}

function animateScoreRing(score) {
    const arc = document.getElementById('score-arc');
    if (!arc) return;
    
    // Calculate stroke-dashoffset for the score
    const circumference = 2 * Math.PI * 85; // r=85
    const offset = circumference - (score / 100) * circumference;
    
    arc.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)';
    arc.setAttribute('stroke-dashoffset', offset);
}

function setupSearch() {
    const input = document.getElementById('search-input');
    const loading = document.getElementById('search-loading');
    
    if (!input) return;
    
    input.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter' && input.value.trim()) {
            const query = input.value.trim().toUpperCase();
            
            if (loading) loading.style.display = 'block';
            input.disabled = true;
            
            // Native redirect instead of single page fetch
            window.location.href = `/entity/${encodeURIComponent(query)}/`;
        }
    });
}

function setupWebSocket() {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/ws/live/`;
    
    try {
        ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
            console.log('WebSocket connected');
            updateConnectionStatus(true);
            ws.send(JSON.stringify({ entity: currentEntity }));
        };
        
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type !== 'subscription') {
                addLiveFeedItem(data);
            }
        };
        
        ws.onclose = () => {
            console.log('WebSocket closed, reconnecting...');
            updateConnectionStatus(false);
            setTimeout(setupWebSocket, 3000);
        };
        
        ws.onerror = () => {
            updateConnectionStatus(false);
        };
    } catch (err) {
        console.log('WebSocket not available');
        updateConnectionStatus(false);
    }
}

function updateConnectionStatus(connected) {
    const indicator = document.querySelector('.status-indicator');
    if (indicator) {
        indicator.style.background = connected ? 'var(--success)' : 'var(--danger)';
        indicator.style.boxShadow = connected 
            ? '0 0 8px rgba(34, 197, 94, 0.5)' 
            : '0 0 8px rgba(239, 68, 68, 0.5)';
    }
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('search-input')?.focus();
        }
        // Escape to blur
        if (e.key === 'Escape') {
            document.activeElement?.blur();
        }
    });
}

function animateOnScroll() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.intel-card.animate-in').forEach(card => {
        observer.observe(card);
    });
}

function animateBars() {
    // Animate score item bars
    document.querySelectorAll('.score-item-fill').forEach((bar, i) => {
        const width = bar.style.width;
        bar.style.width = '0%';
        bar.style.transition = 'width 0.8s cubic-bezier(0.22, 1, 0.36, 1)';
        setTimeout(() => {
            bar.style.width = width;
        }, i * 100);
    });
    
    // Animate macro bars
    document.querySelectorAll('.macro-fill').forEach((bar, i) => {
        const width = bar.style.width;
        bar.style.width = '0%';
        bar.style.transition = 'width 1s cubic-bezier(0.22, 1, 0.36, 1)';
        setTimeout(() => {
            bar.style.width = width;
        }, 200 + i * 80);
    });
}

// ═══════════════════════════════════════════════════════════════
// GEOSPATIAL VISUALIZATION
// ═══════════════════════════════════════════════════════════════

function initGeospatial() {
    const mapContainer = document.getElementById('geo-map');
    if (!mapContainer) return;
    
    // Create animated radar effect
    const radar = document.createElement('div');
    radar.className = 'radar-sweep';
    mapContainer.appendChild(radar);
    
    // Add pulsing markers for Indian locations
    const locations = [
        { x: 25, y: 35, label: 'Jamnagar Refinery', activity: 'high' },
        { x: 70, y: 30, label: 'Haldia Port', activity: 'medium' },
        { x: 80, y: 55, label: 'Chennai Port', activity: 'high' },
        { x: 45, y: 25, label: 'Mundra Port', activity: 'high' },
        { x: 55, y: 60, label: 'Bangalore Tech Park', activity: 'medium' },
        { x: 35, y: 45, label: 'Mumbai JNPT', activity: 'high' }
    ];
    
    locations.forEach(loc => {
        const marker = document.createElement('div');
        marker.className = `geo-marker ${loc.activity}`;
        marker.style.left = loc.x + '%';
        marker.style.top = loc.y + '%';
        marker.setAttribute('data-tooltip', loc.label);
        
        const ping = document.createElement('div');
        ping.className = 'marker-ping';
        marker.appendChild(ping);
        
        mapContainer.appendChild(marker);
    });
    
    // Simulate data updates with smooth animations
    setInterval(() => {
        const vehicles = document.getElementById('vehicles-count');
        const activity = document.getElementById('activity-score');
        const buildings = document.getElementById('buildings-count');
        const change = document.getElementById('change-pct');
        
        if (vehicles) {
            const v = 800 + Math.floor(Math.random() * 100);
            animateNumber(vehicles, v, 600);
        }
        
        if (activity) {
            const a = 85 + Math.floor(Math.random() * 12);
            activity.textContent = a + '%';
            activity.style.transition = 'color 0.3s ease';
            activity.style.color = a > 92 ? 'var(--danger)' : a > 88 ? 'var(--warning)' : 'var(--success)';
        }
        
        if (buildings) {
            const b = 10 + Math.floor(Math.random() * 5);
            buildings.textContent = b;
        }
        
        if (change) {
            const c = 15 + Math.floor(Math.random() * 8);
            change.textContent = '+' + c + '%';
        }
    }, 5000);
}

// ═══════════════════════════════════════════════════════════════
// DASHBOARD UPDATES
// ═══════════════════════════════════════════════════════════════

function updateDashboard(data) {
    // Update entity displays
    const entityName = document.getElementById('entity-name');
    const signalEntity = document.getElementById('signal-entity');
    
    if (entityName) entityName.textContent = data.entity?.ticker || currentEntity;
    if (signalEntity) signalEntity.textContent = data.entity?.ticker || currentEntity;
    
    // Update beat model
    const beat = data.predictions?.earningsBeat?.probability 
        ? Math.round(data.predictions.earningsBeat.probability * 100)
        : 78;
    const direction = data.predictions?.priceTarget?.direction || 'up';
    
    const beatBar = document.getElementById('beat-bar');
    const beatText = document.getElementById('beat-text');
    
    if (beatBar) {
        beatBar.style.width = beat + '%';
        beatBar.className = `signal-bar-fill ${direction === 'up' ? 'good' : direction === 'down' ? 'danger' : 'warning'}`;
        pulseElement(beatBar);
    }
    
    if (beatText) {
        beatText.innerHTML = `${direction === 'up' ? '▲' : '▼'} ${beat}% Beat Model`;
        beatText.className = direction === 'up' ? 'good' : 'danger';
    }
    
    // Update signal badge
    const rec = (data.aiSummary?.recommendation || 'BUY').toLowerCase();
    const badge = document.getElementById('signal-badge');
    if (badge) {
        badge.textContent = rec.toUpperCase();
        badge.className = `signal-badge ${rec}`;
        pulseElement(badge);
    }
    
    // Update confidence
    const conf = data.aiSummary?.confidence 
        ? Math.round(data.aiSummary.confidence * 100)
        : 87;
    const confValue = document.getElementById('signal-conf-value');
    if (confValue) {
        confValue.textContent = conf;
        pulseElement(confValue);
    }
    
    // Update intelligence score
    const scoreEl = document.getElementById('intel-score');
    if (scoreEl && data.intelligenceScore) {
        scoreEl.textContent = data.intelligenceScore.score || 87;
    }
    
    // Update AI summary
    const summaryText = document.getElementById('ai-summary-text');
    if (summaryText && data.aiSummary?.text) {
        summaryText.textContent = data.aiSummary.text;
    }
    
    // Update news feed
    if (data.liveFeed && data.liveFeed.length > 0) {
        updateNewsFeed(data.liveFeed);
    }
    
    // Update Geospatial Analysis Live View
    if (data.geospatial) {
        const overlay = document.getElementById('map-overlay');
        const placeholder = document.getElementById('map-placeholder');
        const container = document.getElementById('geo-images-container');
        
        if (overlay) overlay.style.display = 'none';
        if (placeholder) placeholder.style.display = 'none';
        
        if (container) {
            container.style.cssText = 'height: 100%; display: flex; gap: 10px; width: 100%;';
            document.getElementById('baseline-img').src = data.geospatial.baseline_image_url;
            document.getElementById('annotated-img').src = data.geospatial.annotated_image_url;
        }
        
        const lat = document.getElementById('geo-lat');
        const lng = document.getElementById('geo-lng');
        const mapLabel = document.getElementById('geo-map-label');
        if(lat && data.geospatial.location) lat.textContent = data.geospatial.location.lat.toFixed(4) + '°N';
        if(lng && data.geospatial.location) lng.textContent = data.geospatial.location.lng.toFixed(4) + '°E';
        if(mapLabel) mapLabel.textContent = currentEntity + ' Region';
        
        const veh = document.getElementById('vehicles-count');
        if(veh && data.geospatial.detections) animateNumber(veh, data.geospatial.detections.vehicles, 800);
        
        const bld = document.getElementById('buildings-count');
        if(bld && data.geospatial.detections) animateNumber(bld, data.geospatial.detections.buildings, 800);
        
        const act = document.getElementById('activity-score');
        if(act && data.geospatial.detections) {
            const score = Math.round(data.geospatial.detections.activity_score * 100);
            act.textContent = score + '%';
            act.style.color = score > 92 ? 'var(--danger)' : score > 88 ? 'var(--warning)' : 'var(--success)';
        }
        
        const chg = document.getElementById('change-pct');
        if(chg && data.geospatial.change_detection) {
            const pct = data.geospatial.change_detection.percent_change.toFixed(1);
            chg.textContent = (data.geospatial.change_detection.new_construction ? '+' : '') + pct + '%';
        }
    }
}

function updateNewsFeed(items) {
    const newsBody = document.getElementById('news-body');
    if (!newsBody) return;
    
    newsBody.innerHTML = '';
    
    items.slice(0, 5).forEach((item, i) => {
        const severity = item.severity === 'positive' ? 'good' 
            : item.severity === 'negative' ? 'danger' 
            : item.severity === 'warning' ? 'warning'
            : '';
        
        const newsItem = document.createElement('div');
        newsItem.className = 'news-item';
        newsItem.style.animationDelay = (i * 0.1) + 's';
        newsItem.innerHTML = `
            <div class="news-indicator ${severity}"></div>
            <div class="news-content">
                <div class="news-title">${item.message}</div>
                <div class="news-meta">${item.source || item.type} · ${formatTime(item.timestamp)} · ML Flagged</div>
            </div>
        `;
        newsBody.appendChild(newsItem);
    });
}

function addLiveFeedItem(item) {
    const newsBody = document.getElementById('news-body');
    if (!newsBody) return;
    
    const severity = item.severity === 'positive' ? 'good' 
        : item.severity === 'warning' ? 'warning'
        : item.severity === 'negative' ? 'danger' 
        : '';
    
    const newsItem = document.createElement('div');
    newsItem.className = 'news-item new-item';
    newsItem.innerHTML = `
        <div class="news-indicator ${severity}"></div>
        <div class="news-content">
            <div class="news-title">${item.message}</div>
            <div class="news-meta">${item.type} · Live · ${new Date().toLocaleTimeString()}</div>
        </div>
    `;
    
    newsBody.insertBefore(newsItem, newsBody.firstChild);
    
    // Flash effect
    setTimeout(() => newsItem.classList.remove('new-item'), 1000);
    
    // Limit items
    while (newsBody.children.length > 6) {
        newsBody.removeChild(newsBody.lastChild);
    }
    
    // Update ticker
    updateTickerItem(item);
}

function updateTickerItem(item) {
    const ticker = document.getElementById('ticker-content');
    if (!ticker) return;
    
    const span = document.createElement('span');
    span.className = 'ticker-item alert';
    span.innerHTML = `⚡ ${item.message}`;
    
    const divider = document.createElement('span');
    divider.className = 'ticker-divider';
    divider.textContent = '◆';
    
    ticker.insertBefore(divider, ticker.firstChild);
    ticker.insertBefore(span, ticker.firstChild);
}

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function pulseElement(el) {
    if (!el) return;
    el.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
    el.style.transform = 'scale(1.05)';
    setTimeout(() => {
        el.style.transform = 'scale(1)';
    }, 150);
}

// Smooth number counter animation
function animateNumber(el, target, duration = 800) {
    if (!el) return;
    const start = parseInt(el.textContent) || 0;
    const diff = target - start;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + diff * eased);
        
        el.textContent = current;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

function formatTime(timestamp) {
    if (!timestamp) return 'Just now';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = (now - date) / 1000;
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return date.toLocaleDateString();
}

function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.classList.remove('show');
        setTimeout(() => existing.remove(), 200);
    }
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Trigger reflow for animation
    notification.offsetHeight;
    
    requestAnimationFrame(() => {
        notification.classList.add('show');
    });
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ═══════════════════════════════════════════════════════════════
// NEWS TICKER CONTROL
// ═══════════════════════════════════════════════════════════════

function pauseTicker() {
    const content = document.getElementById('ticker-content');
    if (content) content.style.animationPlayState = 'paused';
}

function resumeTicker() {
    const content = document.getElementById('ticker-content');
    if (content) content.style.animationPlayState = 'running';
}

// Pause on hover
document.addEventListener('DOMContentLoaded', () => {
    const ticker = document.querySelector('.ticker-track');
    if (ticker) {
        ticker.addEventListener('mouseenter', pauseTicker);
        ticker.addEventListener('mouseleave', resumeTicker);
    }
});

// ═══════════════════════════════════════════════════════════════
// START APPLICATION
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', runPreloader);

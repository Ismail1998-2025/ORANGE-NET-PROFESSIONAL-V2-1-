const CONFIG = {
    cards: [
        { username: '2269727192', password: '455427' },
        { username: 'admin', password: '12345' },
        { username: '1234567890', password: '123456' },
        { username: '9876543210', password: '654321' }
    ],
    sessionTime: 8 * 3600
};

let stream = null;
let scanning = false;
let currentUser = '';

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => document.getElementById('loading').classList.add('hidden'), 500);
    createParticles();
});

function createParticles() {
    const particles = document.getElementById('particles');
    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.style.position = 'absolute';
        particle.style.width = '2px';
        particle.style.height = '2px';
        particle.style.background = 'rgba(255, 102, 0, 0.5)';
        particle.style.borderRadius = '50%';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animation = `float ${5 + Math.random() * 10}s infinite ease-in-out`;
        particles.appendChild(particle);
    }
}

function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    if (tab === 'manual') {
        document.querySelectorAll('.tab')[0].classList.add('active');
        document.getElementById('manualTab').classList.add('active');
    } else {
        document.querySelectorAll('.tab')[1].classList.add('active');
        document.getElementById('smartTab').classList.add('active');
    }
}

function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (validateLogin(username, password)) {
        currentUser = username;
        showAlert('✓ دخول ناجح!', 'success');
        playSound(800);
        vibrate([100]);
        setTimeout(showSuccess, 800);
    } else {
        showAlert('✗ بيانات غير صحيحة', 'error');
        playSound(400);
        vibrate([100, 50, 100]);
        document.getElementById('password').value = '';
    }
}

function validateLogin(u, p) {
    return CONFIG.cards.some(c => c.username === u && c.password === p);
}

async function startSmartScan() {
    document.getElementById('cameraModal').classList.add('show');
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
        });
        document.getElementById('video').srcObject = stream;
        scanning = true;
        scanLoop();
    } catch (err) {
        showAlert('❌ لا يمكن الوصول للكاميرا', 'error');
        closeCamera();
    }
}

async function scanLoop() {
    if (!scanning) return;

    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        // تحسين الصورة
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        enhanceImage(imageData);
        ctx.putImageData(imageData, 0, 0);

        try {
            if (typeof Tesseract !== 'undefined') {
                const { data: { text } } = await Tesseract.recognize(
                    canvas,
                    'eng+ara',
                    {
                        logger: () => {},
                        tessedit_char_whitelist: '0123456789',
                        tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK
                    }
                );

                const numbers = text.match(/\d+/g) || [];
                if (numbers.length >= 2) {
                    const username = numbers[0];
                    const password = numbers[1];

                    if (validateLogin(username, password)) {
                        currentUser = username;
                        document.getElementById('scanStatus').textContent = '✓ تم التعرف بنجاح!';
                        playSound(900);
                        vibrate([100, 50, 100, 50, 100]);

                        scanning = false;
                        setTimeout(() => {
                            closeCamera();
                            showSuccess();
                        }, 1000);
                        return;
                    }
                }
            }
        } catch (err) {
            console.log('Scanning...');
        }
    }

    if (scanning) {
        setTimeout(scanLoop, 500);
    }
}

function enhanceImage(imageData) {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const enhanced = gray < 128 ? Math.max(0, gray - 50) : Math.min(255, gray + 50);
        data[i] = data[i + 1] = data[i + 2] = enhanced;
    }
}

function closeCamera() {
    scanning = false;
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    document.getElementById('cameraModal').classList.remove('show');
    document.getElementById('scanStatus').textContent = 'جاري المسح الذكي...';
}

function showSuccess() {
    document.getElementById('loginPage').classList.remove('active');
    document.getElementById('successPage').classList.add('active');
    document.getElementById('sessionUser').textContent = currentUser;
    startTimer();
}

function startTimer() {
    let time = CONFIG.sessionTime;
    const timer = setInterval(() => {
        const h = String(Math.floor(time / 3600)).padStart(2, '0');
        const m = String(Math.floor((time % 3600) / 60)).padStart(2, '0');
        const s = String(time % 60).padStart(2, '0');
        document.getElementById('sessionTimer').textContent = `${h}:${m}:${s}`;
        if (--time < 0) clearInterval(timer);
    }, 1000);
}

function goBack() {
    document.getElementById('successPage').classList.remove('active');
    document.getElementById('loginPage').classList.add('active');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

function logout() {
    if (confirm('هل تريد قطع الاتصال؟')) location.reload();
}

function showSales() {
    document.getElementById('salesModal').classList.add('show');
}

function closeSales() {
    document.getElementById('salesModal').classList.remove('show');
}

function openWhatsApp() {
    window.open('https://wa.me/+966501234567', '_blank');
}

function showAlert(msg, type) {
    const alert = document.getElementById('alert');
    alert.textContent = msg;
    alert.className = 'alert ' + type + ' show';
    setTimeout(() => alert.classList.remove('show'), 4000);
}

function playSound(freq) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
}

function vibrate(pattern) {
    if (navigator.vibrate) navigator.vibrate(pattern);
}

console.log('%c ORANGE NET - Professional v2.0', 'color: #FF6600; font-size: 18px; font-weight: bold; text-shadow: 2px 2px 4px rgba(0,0,0,0.5);');

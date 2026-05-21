/**
 * ================================
 * FREECONVERTER - APPLICATION
 * ================================
 */

// ================================
// CLASE TOAST
// ================================
class Toast {
    constructor(message, type = 'info', duration = 4000) {
        this.message = message;
        this.type = type;
        this.duration = duration;
        this.element = null;
        this.show();
    }

    show() {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast--${this.type}`;
        const iconSVG = {
            success: '<svg class="toast-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/></svg>',
            error: '<svg class="toast-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
            warning: '<svg class="toast-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
            info: '<svg class="toast-icon" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6h1.5z"/></svg>'
        };
        toast.innerHTML = `
            ${iconSVG[this.type] || iconSVG.info}
            <span class="toast-message">${this.message}</span>
            <button class="toast-close" aria-label="Cerrar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        `;
        toast.querySelector('.toast-close').addEventListener('click', () => this.remove());
        container.appendChild(toast);
        this.element = toast;
        if (this.duration > 0) setTimeout(() => this.remove(), this.duration);
    }

    remove() {
        if (this.element) {
            this.element.style.animation = 'slideIn 300ms ease-out reverse forwards';
            setTimeout(() => this.element?.remove(), 300);
        }
    }
}

// ================================
// FUNCIONES ÚTILES
// ================================
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function getImageInfo(file, img) {
    return `${file.name} • ${formatFileSize(file.size)} • ${img.width}x${img.height}px`;
}

function isImageFile(file) {
    return ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type);
}

function isDocumentFile(file) {
    const validTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain', 'text/rtf', 'application/rtf'
    ];
    return validTypes.includes(file.type) || /\.(pdf|doc|docx|txt|rtf)$/i.test(file.name);
}

function isVideoFile(file) {
    return file.type.startsWith('video/');
}

function isValidUrl(string) {
    try { new URL(string); return true; } catch (_) { return false; }
}

// ================================
// MÓDULO: CONVERTIDOR DE IMÁGENES
// ================================
class ImageConverter {
    constructor() {
        this.dropZone = document.getElementById('imageDropZone');
        this.input = document.getElementById('imageInput');
        this.previewSection = document.getElementById('imagePreviewSection');
        this.originalImage = document.getElementById('originalImage');
        this.convertedCanvas = document.getElementById('convertedCanvas');
        this.convertedInfo = document.getElementById('convertedInfo');
        this.originalInfo = document.getElementById('originalInfo');
        this.downloadBtn = document.getElementById('downloadImageBtn');
        this.widthInput = document.getElementById('widthInput');
        this.heightInput = document.getElementById('heightInput');
        this.aspectRatioCheckbox = document.getElementById('maintainAspectRatio');
        this.paletteContainer = document.getElementById('colorPalette');
        this.formatButtons = document.querySelectorAll('#imageFormatSelector .format-btn');
        this.currentFile = null;
        this.currentImage = null;
        this.originalAspectRatio = 1;
        this.selectedFormat = 'image/webp';
        this.init();
    }

    init() {
        this.dropZone.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); this.dropZone.classList.add('drop-zone--active'); });
        this.dropZone.addEventListener('dragleave', (e) => { e.preventDefault(); e.stopPropagation(); this.dropZone.classList.remove('drop-zone--active'); });
        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault(); e.stopPropagation();
            this.dropZone.classList.remove('drop-zone--active');
            const file = e.dataTransfer.files[0];
            if (file && isImageFile(file)) this.handleFileSelect(file);
            else new Toast('Por favor, selecciona un archivo de imagen válido', 'error');
        });
        this.dropZone.addEventListener('click', () => this.input.click());
        this.input.addEventListener('change', (e) => this.handleFileSelect(e.target.files[0]));
        
        this.widthInput.addEventListener('input', () => this.handleSizeChange('width'));
        this.heightInput.addEventListener('input', () => this.handleSizeChange('height'));
        this.formatButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFormatChange(e));
        });
        this.downloadBtn.addEventListener('click', () => this.downloadConverted());
    }

    handleFileSelect(file) {
        if (!file || !isImageFile(file)) { new Toast('Archivo inválido', 'error'); return; }
        if (file.size > 50 * 1024 * 1024) { new Toast('El archivo es demasiado grande. Máximo 50MB', 'error'); return; }
        this.currentFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                setTimeout(() => {
                    this.currentImage = img;
                    this.originalAspectRatio = img.width / img.height;
                    this.widthInput.value = img.width;
                    this.heightInput.value = img.height;
                    this.originalImage.src = img.src;
                    this.originalInfo.textContent = getImageInfo(file, img);
                    this.convertImage();
                    this.extractPalette();
                    this.previewSection.style.display = 'block';
                    new Toast('Imagen cargada correctamente', 'success');
                }, 300);
            };
            img.onerror = () => new Toast('Error al cargar la imagen', 'error');
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    handleFormatChange(e) {
        const btn = e.target.closest('.format-btn');
        if (!btn) return;
        this.formatButtons.forEach(b => b.classList.remove('format-btn--active'));
        btn.classList.add('format-btn--active');
        this.selectedFormat = btn.dataset.format;
        if (this.currentImage) this.convertImage();
    }

    handleSizeChange(origin) {
        if (!this.currentImage) return;
        const width = parseInt(this.widthInput.value);
        const height = parseInt(this.heightInput.value);
        if (this.aspectRatioCheckbox.checked) {
            if (origin === 'width' && width) this.heightInput.value = Math.round(width / this.originalAspectRatio);
            else if (origin === 'height' && height) this.widthInput.value = Math.round(height * this.originalAspectRatio);
        }
        this.convertImage();
    }

    extractPalette() {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 100; canvas.height = 100;
        ctx.drawImage(this.currentImage, 0, 0, 100, 100);
        const data = ctx.getImageData(0, 0, 100, 100).data;
        const colorCounts = {};
        for (let i = 0; i < data.length; i += 16) {
            const hex = this.rgbToHex(data[i], data[i+1], data[i+2]);
            colorCounts[hex] = (colorCounts[hex] || 0) + 1;
        }
        const colors = Object.entries(colorCounts).sort((a,b) => b[1]-a[1]).slice(0, 5).map(e => e[0]);
        this.renderPalette(colors);
    }

    rgbToHex(r, g, b) {
        return "#" + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join("");
    }

    renderPalette(colors) {
        this.paletteContainer.innerHTML = '';
        colors.forEach(hex => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = hex;
            const r = parseInt(hex.slice(1,3), 16), g = parseInt(hex.slice(3,5), 16), b = parseInt(hex.slice(5,7), 16);
            swatch.style.color = (r*0.299 + g*0.587 + b*0.114) / 255 > 0.5 ? '#000' : '#fff';
            swatch.innerHTML = `<span>${hex}</span>`;
            swatch.onclick = () => {
                navigator.clipboard.writeText(hex);
                new Toast(`Copiado: ${hex}`, 'success', 2000);
            };
            this.paletteContainer.appendChild(swatch);
        });
    }

    convertImage() {
        const canvas = this.convertedCanvas;
        const ctx = canvas.getContext('2d');
        const w = parseInt(this.widthInput.value) || this.currentImage.width;
        const h = parseInt(this.heightInput.value) || this.currentImage.height;
        canvas.width = w; canvas.height = h;
        ctx.drawImage(this.currentImage, 0, 0, w, h);
        const dataUrl = canvas.toDataURL(this.selectedFormat, 0.9);
        const convertedSize = Math.round((dataUrl.length * 3) / 4);
        const compression = Math.round((1 - convertedSize / this.currentFile.size) * 100);
        this.convertedInfo.textContent = `${formatFileSize(convertedSize)} • ${compression > 0 ? '-' : '+'}${Math.abs(compression)}%`;
    }

    downloadConverted() {
        if (!this.currentImage) return;
        const ext = this.selectedFormat.split('/')[1];
        const canvas = this.convertedCanvas;
        const dataUrl = canvas.toDataURL(this.selectedFormat, 0.9);
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `freeconverter-${Date.now()}.${ext}`;
        link.click();
        new Toast(`Imagen descargada como ${ext.toUpperCase()}`, 'success');
    }

    reset() {
        this.currentFile = null; this.currentImage = null;
        this.previewSection.style.display = 'none';
        this.input.value = '';
        this.paletteContainer.innerHTML = '';
        new Toast('Convertidor restablecido', 'info');
    }
}
// ================================
// MÓDULO: EXTRACTOR DE AUDIO
// ================================
class AudioExtractor {
    constructor() {
        this.videoDropZone = document.getElementById('videoDropZone');
        this.videoInput = document.getElementById('videoInput');
        this.videoPreviewSection = document.getElementById('videoPreviewSection');
        this.videoPreview = document.getElementById('videoPreview');
        this.videoInfo = document.getElementById('videoInfo');
        this.processingStatus = document.getElementById('processingStatus');
        this.processingMessage = document.getElementById('processingMessage');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.extractBtn = document.getElementById('extractAudioBtn');
        this.currentFile = null;
        this.currentUrl = null; 
        this.selectedAudioFormat = 'wav';
        this.audioContext = null;
        this.init();
    }

    init() {
        this.videoDropZone.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); this.videoDropZone.classList.add('drop-zone--active'); });
        this.videoDropZone.addEventListener('dragleave', (e) => { e.preventDefault(); e.stopPropagation(); this.videoDropZone.classList.remove('drop-zone--active'); });
        this.videoDropZone.addEventListener('drop', (e) => {
            e.preventDefault(); e.stopPropagation();
            this.videoDropZone.classList.remove('drop-zone--active');
            const file = e.dataTransfer.files[0];
            if (file && isVideoFile(file)) this.handleFileSelect(file);
            else new Toast('Por favor, selecciona un archivo de video válido', 'error');
        });
        this.videoDropZone.addEventListener('click', () => this.videoInput.click());
        this.videoInput.addEventListener('change', (e) => this.handleFileSelect(e.target.files[0]));
        this.extractBtn.addEventListener('click', () => this.extractAudio());
    }

    handleFileSelect(file) {
        if (!file || !isVideoFile(file)) { new Toast('Archivo de video inválido', 'error'); return; }
        if (file.size > 500 * 1024 * 1024) { new Toast('El archivo es demasiado grande. Máximo 500MB', 'error'); return; }
        this.currentFile = file;
        this.currentUrl = null;
        const fileURL = URL.createObjectURL(file);
        this.videoPreview.src = fileURL;
        this.videoPreview.onloadedmetadata = () => {
            this.displayVideoInfo(file.name, file.size);
            this.videoPreviewSection.style.display = 'block';
            new Toast('Video cargado correctamente', 'success');
        };
        this.videoPreview.onerror = () => new Toast('Error al cargar el video', 'error');
    }

    displayVideoInfo(filename, filesize) {
        const duration = Math.floor(this.videoPreview.duration || 0);
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        const sizeText = typeof filesize === 'number' ? formatFileSize(filesize) : filesize;
        this.videoInfo.innerHTML = `
            <strong>Archivo:</strong> ${filename}<br>
            <strong>Tamaño:</strong> ${sizeText}<br>
            <strong>Duración:</strong> ${minutes}:${seconds.toString().padStart(2, '0')}<br>
            <strong>Tipo:</strong> ${this.currentFile ? 'Archivo local' : 'URL remota'}
        `;
    }

    // ============================================================
    // EXTRACCIÓN REAL DE AUDIO con Web Audio API
    // Funciona con archivos locales. Para URLs remotas sin CORS falla
    // con mensaje claro al usuario.
    // ============================================================
    async extractAudio() {
        if (!this.currentFile) {
            new Toast('Por favor, carga un video primero', 'warning');
            return;
        }

        this.processingStatus.style.display = 'flex';
        this.processingMessage.textContent = 'Extrayendo audio...';
        this.processingStatus.style.color = 'var(--text-primary)';
        this.extractBtn.disabled = true;
        this.setProgress(10);

        try {
            // Obtener ArrayBuffer del video
            let arrayBuffer;
            if (this.currentFile) {
                arrayBuffer = await this.currentFile.arrayBuffer();
            } else {
                // Este caso ya no debería ocurrir con la lógica de handleUrlSubmit mejorada,
                // pero lo mantenemos por seguridad.
                const response = await fetch(this.proxyUrl + encodeURIComponent(this.currentUrl));
                const blob = await response.blob();
                arrayBuffer = await blob.arrayBuffer();
            }

            this.setProgress(40);

            // Decodificar audio con Web Audio API
            this.audioContext = this.audioContext || new (window.AudioContext || window.webkitAudioContext)();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer.slice(0));
            this.setProgress(70);

            // Convertir AudioBuffer a WAV (nativo en el browser)
            const wavBlob = this.audioBufferToWav(audioBuffer);
            this.setProgress(90);

            // Si el formato pedido es mp3 o aac, avisamos que se descarga como WAV
            // (la conversión a mp3/aac real requiere FFmpeg.wasm)
            let filename, blob;
            if (this.selectedAudioFormat === 'wav') {
                blob = wavBlob;
                filename = `audio-${Date.now()}.wav`;
            } else {
                // Para mp3/aac descargamos WAV con nota al usuario
                blob = wavBlob;
                filename = `audio-${Date.now()}.wav`;
                new Toast(`Nota: el browser no puede codificar ${this.selectedAudioFormat.toUpperCase()} nativo. Se descarga como WAV de alta calidad. Para MP3/AAC real integra FFmpeg.wasm.`, 'warning', 8000);
            }

            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `audio-${Date.now()}.wav`;
            link.click();
            URL.revokeObjectURL(link.href);

            this.setProgress(100);
            this.processingMessage.textContent = '¡Audio extraído correctamente!';
            this.processingStatus.style.color = 'var(--success, #22c55e)';
            new Toast('Audio descargado', 'success');

        } catch (err) {
            console.error(err);
            const msg = err.message.includes('CORS') || err.message.includes('fetch')
                ? 'No se pudo acceder al video remoto (CORS). Usa un archivo local.'
                : 'Error al extraer el audio: ' + err.message;
            new Toast(msg, 'error', 7000);
            this.processingStatus.style.display = 'none';
        } finally {
            this.extractBtn.disabled = false;
            setTimeout(() => {
                if (this.processingStatus.style.display !== 'none') {
                    this.processingStatus.style.display = 'none';
                }
            }, 3000);
        }
    }

    setProgress(pct) {
        this.progressFill.style.width = pct + '%';
        this.progressText.textContent = pct + '%';
    }

    // ============================================================
    // Convierte AudioBuffer a WAV blob (sin librerías externas)
    // ============================================================
    audioBufferToWav(buffer) {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const format = 1; // PCM
        const bitDepth = 16;
        const samples = buffer.length;
        const blockAlign = numChannels * (bitDepth / 8);
        const byteRate = sampleRate * blockAlign;
        const dataSize = samples * blockAlign;
        const bufferSize = 44 + dataSize;
        const arrayBuf = new ArrayBuffer(bufferSize);
        const view = new DataView(arrayBuf);

        // RIFF header
        this.writeString(view, 0, 'RIFF');
        view.setUint32(4, 36 + dataSize, true);
        this.writeString(view, 8, 'WAVE');
        this.writeString(view, 12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, format, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, byteRate, true);
        view.setUint16(32, blockAlign, true);
        view.setUint16(34, bitDepth, true);
        this.writeString(view, 36, 'data');
        view.setUint32(40, dataSize, true);

        // PCM samples — interleave channels
        let offset = 44;
        for (let i = 0; i < samples; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
                view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
                offset += 2;
            }
        }

        return new Blob([arrayBuf], { type: 'audio/wav' });
    }

    writeString(view, offset, str) {
        for (let i = 0; i < str.length; i++) {
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    }

    reset() {
        this.currentFile = null; this.currentUrl = null;
        this.videoPreviewSection.style.display = 'none';
        this.processingStatus.style.display = 'none';
        this.progressFill.style.width = '0%';
        this.progressText.textContent = '0%';
        this.processingMessage.textContent = 'Extrayendo audio del video...';
        this.processingStatus.style.color = '';
        this.videoPreview.src = '';
        this.videoInput.value = '';
        new Toast('Extractor restablecido', 'info');
    }
}

// ================================
// MÓDULO: GENERADOR DE QR
// ================================
class QRGenerator {
    constructor() {
        this.input = document.getElementById('qrInput');
        this.btn = document.getElementById('generateQrBtn');
        this.resultSection = document.getElementById('qrResultSection');
        this.qrContainer = document.getElementById('qrcode');
        this.downloadBtn = document.getElementById('downloadQrBtn');
        this.qrInstance = null;
        this.init();
    }

    init() {
        this.btn.addEventListener('click', () => this.generate());
        this.input.addEventListener('keypress', (e) => { if (e.key === 'Enter') this.generate(); });
        this.downloadBtn.addEventListener('click', () => this.download());
    }

    generate() {
        const value = this.input.value.trim();
        if (!value) { new Toast('Ingresa un texto o URL', 'warning'); return; }

        this.qrContainer.innerHTML = '';
        this.qrInstance = new QRCode(this.qrContainer, {
            text: value,
            width: 256,
            height: 256,
            colorDark : "#000000",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });

        this.resultSection.style.display = 'block';
        new Toast('¡QR Generado!', 'success');
    }

    download() {
        const canvas = this.qrContainer.querySelector('canvas');
        const img = this.qrContainer.querySelector('img');
        
        // Intentamos obtener la imagen del canvas (más fiable) o del tag img
        const dataUrl = canvas ? canvas.toDataURL("image/png") : (img ? img.src : null);

        if (!dataUrl || dataUrl === window.location.href) {
            new Toast('Genera un QR antes de descargar', 'warning');
            return;
        }

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `qr-code-${Date.now()}.png`;
        link.click();
        new Toast('Código QR descargado', 'success');
    }
}

// ================================
// GESTOR DE TABS
// ================================
class TabManager {
    constructor() {
        this.tabs = document.querySelectorAll('.tab-btn');
        this.contents = document.querySelectorAll('.tab-content');
        this.init();
    }

    init() {
        this.tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                this.tabs.forEach(t => t.classList.remove('tab-btn--active'));
                this.contents.forEach(c => c.classList.remove('tab-content--active'));
                tab.classList.add('tab-btn--active');
                document.getElementById(tab.dataset.tab)?.classList.add('tab-content--active');
            });
        });
    }
}

// ================================
// MÓDULO: GENERADOR DE CONTRASEÑAS
// ================================
class PasswordGenerator {
    constructor() {
        this.lengthSlider = document.getElementById('passwordLength');
        this.lengthValue = document.getElementById('lengthValue');
        this.includeUppercase = document.getElementById('includeUppercase');
        this.includeNumbers = document.getElementById('includeNumbers');
        this.includeSymbols = document.getElementById('includeSymbols');
        this.passwordOutput = document.getElementById('passwordOutput');
        this.generateBtn = document.getElementById('generatePasswordBtn');
        this.copyBtn = document.getElementById('copyPasswordBtn');
        this.strengthFill = document.getElementById('strengthFill');
        this.strengthText = document.getElementById('strengthText');
        this.init();
    }

    init() {
        if (!this.lengthSlider) return;
        this.lengthSlider.addEventListener('input', () => {
            this.lengthValue.textContent = this.lengthSlider.value;
            this.generatePassword();
        });
        [this.includeUppercase, this.includeNumbers, this.includeSymbols].forEach(input => {
            input?.addEventListener('change', () => this.generatePassword());
        });
        this.generateBtn?.addEventListener('click', () => this.generatePassword());
        this.copyBtn?.addEventListener('click', () => this.copyPassword());
        this.generatePassword();
    }

    generatePassword() {
        const length = parseInt(this.lengthSlider.value);
        let charset = 'abcdefghijklmnopqrstuvwxyz';
        if (this.includeUppercase.checked) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (this.includeNumbers.checked) charset += '0123456789';
        if (this.includeSymbols.checked) charset += '!@#$%^&*()_+[]{}|;:,.<>?';
        if (!charset) { this.passwordOutput.value = ''; this.updateStrength(''); return; }
        let pwd = '';
        for (let i = 0; i < length; i++) pwd += charset.charAt(Math.floor(Math.random() * charset.length));
        this.passwordOutput.value = pwd;
        this.updateStrength(pwd);
    }

    updateStrength(pwd) {
        let score = pwd.length * 4;
        if (/[A-Z]/.test(pwd)) score += 10;
        if (/[0-9]/.test(pwd)) score += 10;
        if (/[^A-Za-z0-9]/.test(pwd)) score += 15;
        let strength = 'Débil', color = 'var(--error)', width = '25%';
        if (score > 60) { strength = 'Segura'; color = 'var(--success)'; width = '100%'; }
        else if (score > 40) { strength = 'Media'; color = 'var(--warning)'; width = '60%'; }
        this.strengthFill.style.width = width;
        this.strengthFill.style.backgroundColor = color;
        this.strengthText.textContent = strength;
    }

    async copyPassword() {
        if (!this.passwordOutput.value) return;
        await navigator.clipboard.writeText(this.passwordOutput.value);
        new Toast('Contraseña copiada', 'success');
    }
}

// ================================
// MÓDULO: CORRECTOR ORTOGRÁFICO
// ================================
class SpellChecker {
    constructor() {
        this.input = document.getElementById('spellInput');
        this.output = document.getElementById('spellOutput');
        this.checkBtn = document.getElementById('checkSpellBtn');
        this.copyBtn = document.getElementById('copySpellBtn');
        this.apiUrl = 'https://api.languagetool.org/v2/check';
        this.init();
    }

    init() {
        this.checkBtn?.addEventListener('click', () => this.checkSpelling());
        this.copyBtn?.addEventListener('click', () => this.copyToClipboard());
    }

    async checkSpelling() {
        const text = this.input.value.trim();

        if (!text) {
            new Toast('Por favor, ingresa un texto para corregir', 'warning');
            return;
        }

        this.setLoading(true);
        this.output.value = '';

        const params = new URLSearchParams();
        params.append('text', text);
        params.append('language', 'es'); // Código para español

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: params
            });

            if (!response.ok) {
                throw new Error('Error al conectar con el servicio de corrección');
            }

            const data = await response.json();
            if (data.matches && data.matches.length > 0) {
                this.applyCorrections(text, data.matches);
            } else {
                this.output.value = text;
                new Toast('No se encontraron errores en el texto', 'info');
            }
        } catch (error) {
            console.error(error);
            new Toast(`Error: ${error.message}`, 'error');
        } finally {
            this.setLoading(false);
        }
    }

    applyCorrections(originalText, matches) {
        let correctedText = originalText;
        // Ordenamos los fallos de atrás hacia adelante para que los índices no cambien al reemplazar
        const sortedMatches = matches.sort((a, b) => b.offset - a.offset);

        for (const match of sortedMatches) {
            if (match.replacements && match.replacements.length > 0) {
                const suggestion = match.replacements[0].value;
                correctedText = correctedText.substring(0, match.offset) +
                                suggestion +
                                correctedText.substring(match.offset + match.length);
            }
        }

        this.output.value = correctedText;
        new Toast('Texto procesado y corregido', 'success');
    }

    setLoading(isLoading) {
        const btnText = this.checkBtn.querySelector('span');
        if (isLoading) {
            this.checkBtn.disabled = true;
            btnText.textContent = 'Analizando texto...';
        } else {
            this.checkBtn.disabled = false;
            btnText.textContent = 'Corregir Ortografía';
        }
    }

    async copyToClipboard() {
        const text = this.output.value;
        if (!text) return;
        
        try {
            await navigator.clipboard.writeText(text);
            new Toast('Texto copiado al portapapeles', 'success');
        } catch (err) {
            new Toast('Error al copiar el texto', 'error');
        }
    }
}

// ================================
// MÓDULO: FORMATEADOR JSON
// ================================
class JsonFormatter {
    constructor() {
        this.jsonInput = document.getElementById('jsonInput');
        this.jsonOutput = document.getElementById('jsonOutput');
        this.formatJsonBtn = document.getElementById('formatJsonBtn');
        this.init();
    }

    init() {
        this.formatJsonBtn?.addEventListener('click', () => {
            try {
                const obj = JSON.parse(this.jsonInput.value);
                this.jsonOutput.value = JSON.stringify(obj, null, 2);
            } catch (e) {
                new Toast('JSON inválido', 'error');
            }
        });
    }
}

// ================================
// INICIALIZACIÓN
// ================================
document.addEventListener('DOMContentLoaded', () => {
    new ImageConverter();
    new AudioExtractor();
    new QRGenerator();
    new PasswordGenerator();
    new SpellChecker();
    new JsonFormatter();
    new TabManager();
    console.log('%c⚡ FreeConverter iniciado', 'color: #00d9ff; font-size: 14px; font-weight: bold;');
});
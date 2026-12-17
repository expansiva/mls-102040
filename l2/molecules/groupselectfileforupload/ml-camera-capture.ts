/// <mls fileReference="_102040_/l2/molecules/groupselectfileforupload/ml-camera-capture.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// CAMERA CAPTURE MOLECULE
// =============================================================================
// Skill Group: groupSelectFileForUpload
// This molecule does NOT contain business logic.
import { html, nothing, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  takePhoto: 'Take photo',
  retake: 'Retake photo',
  addPhoto: 'Add photo',
  chooseFile: 'Choose from files',
  capture: 'Capture',
  switchCamera: 'Switch camera',
  cancel: 'Cancel',
  done: 'Done',
  starting: 'Starting camera...',
  denied: 'Camera access was denied. You can choose a file instead.',
  unavailable: 'No camera available. You can choose a file instead.',
  remove: 'Remove photo',
  photo: 'Photo',
  loading: 'Loading...',
  viewfinder: 'Camera viewfinder',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    takePhoto: 'Tirar foto',
    retake: 'Tirar outra foto',
    addPhoto: 'Adicionar foto',
    chooseFile: 'Escolher arquivo',
    capture: 'Capturar',
    switchCamera: 'Trocar câmera',
    cancel: 'Cancelar',
    done: 'Concluir',
    starting: 'Abrindo a câmera...',
    denied: 'O acesso à câmera foi negado. Você pode escolher um arquivo.',
    unavailable: 'Nenhuma câmera disponível. Você pode escolher um arquivo.',
    remove: 'Remover foto',
    photo: 'Foto',
    loading: 'Carregando...',
    viewfinder: 'Visor da câmera',
  },
};
/// **collab_i18n_end**

type CameraState = 'closed' | 'starting' | 'live' | 'denied' | 'unavailable';

@customElement('groupselectfileforupload--ml-camera-capture')
export class MlCameraCaptureMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `camera-capture-${MlCameraCaptureMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper', 'Trigger'];
  // Trigger may carry the consumer's controls, so it is a live slot; Label and Helper are content.
  protected usesLiveSlots = true;

  // ===========================================================================
  // PROPERTIES — From Contract
  // ===========================================================================
  @propertyDataSource({ type: Array })
  value: File[] = [];

  @propertyDataSource({ type: String })
  error: string = '';

  @propertyDataSource({ type: Boolean })
  multiple: boolean = false;

  @propertyDataSource({ type: String })
  accept: string = '';

  @propertyDataSource({ type: Number, attribute: 'max-size-kb' })
  maxSizeKb: number = 0;

  @propertyDataSource({ type: Number, attribute: 'max-files' })
  maxFiles: number = 0;

  @propertyDataSource({ type: Boolean })
  disabled: boolean = false;

  @propertyDataSource({ type: Boolean })
  loading: boolean = false;

  // ===========================================================================
  // INTERNAL STATE
  // ===========================================================================
  @state()
  private isDragging: boolean = false;

  @state()
  private camera: CameraState = 'closed';

  @state()
  private cameraCount: number = 0;

  private stream: MediaStream | null = null;
  private facingMode: 'environment' | 'user' = 'environment';
  private previewUrls = new Map<File, string>();

  // ===========================================================================
  // LIFECYCLE
  // ===========================================================================
  disconnectedCallback() {
    this.stopStream();
    this.camera = 'closed';
    for (const url of this.previewUrls.values()) URL.revokeObjectURL(url);
    this.previewUrls.clear();
    super.disconnectedCallback();
  }

  updated(changedProps: Map<string, unknown>) {
    super.updated(changedProps);
    this.releaseStalePreviews();
    if ((this.disabled || this.loading) && this.camera !== 'closed') this.closeCamera(false);
  }

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(_key: string, _value: any) {
    this.requestUpdate();
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private isBusy(): boolean {
    return this.disabled || this.loading;
  }

  private handleTriggerClick() {
    if (this.isBusy()) return;
    this.startCapture();
  }

  private handleTriggerKeyDown(e: KeyboardEvent) {
    if (this.isBusy()) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.startCapture();
    }
  }

  // Touch devices get the native camera app (better quality and focus); desktops get the
  // live viewfinder; without camera access the capture input falls back to the file dialog.
  private startCapture() {
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (coarse || !navigator.mediaDevices?.getUserMedia) {
      this.openInput('capture');
      return;
    }
    this.openCamera();
  }

  private openInput(kind: 'capture' | 'files') {
    this.querySelector<HTMLInputElement>(`input[data-input="${kind}"]`)?.click();
  }

  private handleInputChange(e: Event) {
    e.stopPropagation();
    const input = e.target as HTMLInputElement;
    if (!this.isBusy()) this.addFiles(Array.from(input.files || []));
    input.value = '';
  }

  private handleDragOver(e: DragEvent) {
    if (this.isBusy()) return;
    e.preventDefault();
    this.isDragging = true;
  }

  private handleDrop(e: DragEvent) {
    if (this.isBusy()) return;
    e.preventDefault();
    this.isDragging = false;
    this.addFiles(Array.from(e.dataTransfer?.files || []));
  }

  private handleRemove(file: File) {
    if (this.isBusy()) return;
    this.value = (this.value || []).filter(f => f !== file);
  }

  // ===========================================================================
  // CAMERA
  // ===========================================================================
  private async openCamera() {
    this.camera = 'starting';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
    } catch (err) {
      const name = (err as DOMException)?.name || '';
      this.camera = name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable';
      return;
    }
    if (this.camera !== 'starting' || !this.isConnected) {
      this.stopStream();
      return;
    }
    this.camera = 'live';
    await this.updateComplete;
    const video = this.querySelector<HTMLVideoElement>('video[data-viewfinder]');
    if (video && this.stream) {
      video.srcObject = this.stream;
      video.play().catch(() => undefined);
    }
    this.querySelector<HTMLButtonElement>('button[data-capture]')?.focus();
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.cameraCount = devices.filter(d => d.kind === 'videoinput').length;
    } catch {
      this.cameraCount = 1;
    }
  }

  private stopStream() {
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }

  private closeCamera(returnFocus: boolean) {
    this.stopStream();
    this.camera = 'closed';
    if (returnFocus) {
      this.updateComplete.then(() => this.querySelector<HTMLElement>('[data-trigger]')?.focus());
    }
  }

  private async switchCamera() {
    this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment';
    this.stopStream();
    await this.openCamera();
  }

  private handleViewfinderKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closeCamera(true);
    }
  }

  private capturePhoto() {
    const video = this.querySelector<HTMLVideoElement>('video[data-viewfinder]');
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!blob) return;
      const file = new File([blob], `photo-${this.timestamp()}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
      this.addFiles([file]);
      if (!this.multiple || this.isFull()) this.closeCamera(true);
    }, 'image/jpeg', 0.92);
  }

  private timestamp(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }

  // ===========================================================================
  // FILE PROCESSING
  // ===========================================================================
  private isFull(): boolean {
    return this.multiple && this.maxFiles > 0 && (this.value || []).length >= this.maxFiles;
  }

  private addFiles(incoming: File[]) {
    if (incoming.length === 0) return;
    const base = this.multiple ? [...(this.value || [])] : [];
    const limit = this.multiple ? (this.maxFiles > 0 ? this.maxFiles : Number.POSITIVE_INFINITY) : 1;
    const accepted: File[] = [];
    const rejected = { type: [] as File[], size: [] as File[], count: [] as File[] };

    for (const file of incoming) {
      if (!this.isImage(file) || !this.isAcceptedType(file)) {
        rejected.type.push(file);
      } else if (this.maxSizeKb > 0 && file.size / 1024 > this.maxSizeKb) {
        rejected.size.push(file);
      } else if (base.length + accepted.length >= limit) {
        rejected.count.push(file);
      } else {
        accepted.push(file);
      }
    }

    if (accepted.length > 0) this.value = [...base, ...accepted];
    for (const reason of ['type', 'size', 'count'] as const) {
      if (rejected[reason].length === 0) continue;
      this.dispatchEvent(new CustomEvent('reject', {
        bubbles: true,
        composed: true,
        detail: { files: rejected[reason], reason },
      }));
    }
  }

  private isImage(file: File): boolean {
    if (file.type) return file.type.startsWith('image/');
    return /\.(png|jpe?g|gif|webp|bmp|heic|heif|avif)$/i.test(file.name);
  }

  private isAcceptedType(file: File): boolean {
    const rules = this.accept.split(',').map(r => r.trim().toLowerCase()).filter(Boolean);
    if (rules.length === 0) return true;
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();
    return rules.some(rule => {
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      if (rule.startsWith('.')) return name.endsWith(rule);
      return type === rule;
    });
  }

  private previewUrl(file: File): string {
    let url = this.previewUrls.get(file);
    if (!url) {
      url = URL.createObjectURL(file);
      this.previewUrls.set(file, url);
    }
    return url;
  }

  private releaseStalePreviews() {
    const current = new Set(this.value || []);
    for (const [file, url] of this.previewUrls) {
      if (current.has(file)) continue;
      URL.revokeObjectURL(url);
      this.previewUrls.delete(file);
    }
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <label id=${`${this.uid}-label`} class="${cn('ml-label mb-1 block text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
      </label>
    `;
  }

  private renderDefaultTrigger(hasPhotos: boolean): TemplateResult {
    const text = this.loading ? this.msg.loading : (!hasPhotos ? this.msg.takePhoto : (this.multiple ? this.msg.addPhoto : this.msg.retake));
    return html`
      <span class="flex items-center justify-center gap-2">
        ${this.loading
          ? html`<span class="ml-spinner inline-block h-4 w-4 animate-spin rounded-full border-2" aria-hidden="true"></span>`
          : html`<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path><circle cx="12" cy="13" r="3"></circle></svg>`}
        <span class="text-sm font-medium">${text}</span>
      </span>
    `;
  }

  private renderTrigger(hasPhotos: boolean, describedBy: string): TemplateResult {
    const busy = this.isBusy();
    const full = this.isFull();
    const inactive = busy || full;
    return html`
      <div
        data-trigger
        role="button"
        tabindex=${inactive ? '-1' : '0'}
        class="${cn(
          'ml-camera-trigger flex min-h-[3rem] w-full items-center justify-center rounded-lg border-2 px-4 py-3 text-center transition',
          this.error ? 'ml-camera-trigger-error' : '',
          this.isDragging ? 'ml-camera-trigger-dragging' : '',
          inactive ? 'ml-disabled' : 'cursor-pointer',
        )}"
        aria-label=${this.hasSlot('Trigger') ? nothing : (hasPhotos && !this.multiple ? this.msg.retake : this.msg.takePhoto)}
        aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label ${this.uid}-trigger-text` : nothing}
        aria-describedby=${describedBy || nothing}
        aria-invalid=${this.error ? 'true' : 'false'}
        aria-disabled=${inactive ? 'true' : 'false'}
        aria-busy=${this.loading ? 'true' : 'false'}
        @click=${() => { if (!full) this.handleTriggerClick(); }}
        @keydown=${(e: KeyboardEvent) => { if (!full) this.handleTriggerKeyDown(e); }}
        @dragover=${this.handleDragOver}
        @dragleave=${() => { this.isDragging = false; }}
        @drop=${this.handleDrop}
      >
        <span id=${`${this.uid}-trigger-text`} class="contents">
          ${this.hasSlot('Trigger') ? this.renderLiveSlot('Trigger', this.getSlotClass('Trigger')) : this.renderDefaultTrigger(hasPhotos)}
        </span>
      </div>
    `;
  }

  private renderViewfinder(): TemplateResult {
    if (this.camera === 'closed') return html``;
    if (this.camera === 'denied' || this.camera === 'unavailable') {
      return html`
        <div class="ml-camera-notice mt-2 flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm" role="alert">
          <span>${this.camera === 'denied' ? this.msg.denied : this.msg.unavailable}</span>
          <button type="button" class="ml-camera-link shrink-0 text-sm font-medium" @click=${() => { this.camera = 'closed'; this.openInput('files'); }}>${this.msg.chooseFile}</button>
        </div>
      `;
    }
    const count = (this.value || []).length;
    return html`
      <div
        class="ml-camera-viewfinder relative mt-2 overflow-hidden rounded-lg"
        role="group"
        aria-label=${this.msg.viewfinder}
        @keydown=${this.handleViewfinderKeyDown}
      >
        <video data-viewfinder class="block aspect-video w-full object-cover" playsinline muted autoplay aria-hidden="true"></video>
        ${this.camera === 'starting'
          ? html`<div class="ml-camera-starting absolute inset-0 flex items-center justify-center text-sm" aria-live="polite">${this.msg.starting}</div>`
          : html``}
        <div class="ml-camera-bar absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-3 py-3">
          <button type="button" class="ml-camera-bar-button rounded-md px-3 py-1.5 text-sm font-medium" @click=${() => this.closeCamera(true)}>
            ${this.multiple && count > 0 ? this.msg.done : this.msg.cancel}
          </button>
          <button
            type="button"
            data-capture
            class="ml-camera-shutter h-14 w-14 rounded-full border-4"
            aria-label=${this.msg.capture}
            ?disabled=${this.camera !== 'live' || this.isFull()}
            @click=${this.capturePhoto}
          ></button>
          ${this.cameraCount > 1
            ? html`<button type="button" class="ml-camera-bar-button rounded-md px-3 py-1.5 text-sm font-medium" aria-label=${this.msg.switchCamera} @click=${this.switchCamera}>
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path><path d="M3 21v-5h5"></path></svg>
              </button>`
            : html`<span class="w-14" aria-hidden="true"></span>`}
        </div>
        ${this.multiple && count > 0
          ? html`<span class="ml-camera-counter absolute right-3 top-3 rounded-full px-2 py-0.5 text-xs font-medium" aria-live="polite">${this.maxFiles > 0 ? `${count}/${this.maxFiles}` : count}</span>`
          : html``}
      </div>
    `;
  }

  private renderPhotos(files: File[]): TemplateResult {
    if (files.length === 0) return html``;
    return html`
      <ul class="${cn('mt-2 grid gap-2', this.multiple ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-1')}" aria-label=${this.msg.photo}>
        ${files.map((file, index) => html`
          <li class="ml-camera-thumb group relative overflow-hidden rounded-lg border">
            <img
              src=${this.previewUrl(file)}
              alt=${`${this.msg.photo} ${index + 1}`}
              class="${cn('block w-full object-cover', this.multiple ? 'aspect-square' : 'max-h-64')}"
            />
            <button
              type="button"
              class="ml-camera-remove absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full text-sm"
              aria-label=${`${this.msg.remove} ${index + 1}`}
              ?disabled=${this.isBusy()}
              @click=${() => this.handleRemove(file)}
            >✕</button>
          </li>
        `)}
      </ul>
    `;
  }

  private renderFeedback(): TemplateResult {
    if (this.error) {
      return html`<p id=${`${this.uid}-error`} class="ml-error-text mt-1 text-xs">${unsafeHTML(String(this.error))}</p>`;
    }
    if (this.hasSlot('Helper')) {
      return html`<p id=${`${this.uid}-helper`} class="${cn('ml-helper mt-1 text-xs', this.getSlotClass('Helper'))}">${unsafeHTML(this.getSlotContent('Helper'))}</p>`;
    }
    return html``;
  }

  // ===========================================================================
  // RENDER
  // ===========================================================================
  render() {
    const lang = this.getMessageKey(messages);
    this.msg = messages[lang];
    const files = this.value || [];
    const busy = this.isBusy();
    const describedBy = this.error ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    const inputAccept = this.accept || 'image/*';
    const showFileLink = this.camera === 'closed' && !this.isFull();

    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        ${this.camera === 'live' || this.camera === 'starting' ? html`` : this.renderTrigger(files.length > 0, describedBy)}
        ${this.renderViewfinder()}
        ${showFileLink
          ? html`<button
              type="button"
              class="ml-camera-link mt-1 text-xs font-medium"
              ?disabled=${busy}
              @click=${() => this.openInput('files')}
            >${this.msg.chooseFile}</button>`
          : html``}
        <input
          data-input="capture"
          class="hidden"
          type="file"
          accept=${inputAccept}
          capture="environment"
          ?multiple=${this.multiple}
          ?disabled=${busy}
          aria-hidden="true"
          tabindex="-1"
          @change=${this.handleInputChange}
          @input=${(e: Event) => e.stopPropagation()}
        />
        <input
          data-input="files"
          class="hidden"
          type="file"
          accept=${inputAccept}
          ?multiple=${this.multiple}
          ?disabled=${busy}
          aria-hidden="true"
          tabindex="-1"
          @change=${this.handleInputChange}
          @input=${(e: Event) => e.stopPropagation()}
        />
        ${this.renderPhotos(files)}
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderFeedback()}
      </div>
    `;
  }
}

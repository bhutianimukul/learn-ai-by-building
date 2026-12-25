// <break-it>: an experiment. Its "why" opens after the reader has predicted and run.
// "Run" is a py-cell run or, in an experiment without a py-cell, a <model-play> or <kinds-play mode="swap"> that generated (mode="next": predicted).
import { getLA } from '../py/client.js';

class BreakIt extends HTMLElement {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    // Listen before anything async, so an early answer is not missed.
    this.done = { predicted: false, ran: false };
    this.addEventListener('predict-q:answered', () => this.mark('predicted'));
    this.addEventListener('py-cell:run', () => this.mark('ran'));
    const played = (e) => {
      if (this.querySelector('py-cell')) return;
      const wanted = ['generate', 'swap'].includes(e.target.getAttribute('mode')) ? 'model-play:generated' : 'model-play:next';
      if (e.type === wanted) this.mark('ran');
    };
    this.addEventListener('model-play:generated', played);
    this.addEventListener('model-play:next', played);

    const LA = (this.LA = await getLA());
    this.lesson = this.closest('[data-lesson]')?.dataset.lesson || LA.lesson?.id || 'page';
    this.why = this.querySelector('[slot="why"]');
    if (!this.why) return;
    const saved = this.id ? LA.store.get(this.key) : null;
    this.done = {
      predicted: this.done.predicted || saved?.predicted || !this.querySelector('predict-q'),
      ran: this.done.ran || saved?.ran || !this.querySelector('py-cell, model-play, kinds-play'),
    };
    const title = document.createElement('p');
    title.className = 'bi-title';
    title.textContent = 'Why';
    this.why.prepend(title);
    this.why.classList.add('bi-why');
    this.wait = document.createElement('p');
    this.wait.className = 'bi-wait';
    this.why.before(this.wait);
    this.classList.add('bi');
    this.update();
  }

  get key() { return `break:${this.lesson}:${this.id}`; }
  get open() { return this.done.predicted && this.done.ran; }

  mark(what) {
    if (this.done[what]) return;
    this.done[what] = true;
    if (!this.why) return;
    if (this.id) this.LA.store.set(this.key, this.done);
    this.update();
    const all = [...document.querySelectorAll('break-it')];
    if (this.open && all.every((b) => !b.why || b.open)) this.LA.progress.mark(this.lesson, 'break-it');
  }

  update() {
    this.why.hidden = !this.open;
    this.wait.hidden = this.open;
    const run = this.querySelector('py-cell') || !this.querySelector('model-play, kinds-play') ? 'run the cell' : 'run the model';
    this.wait.textContent = this.done.predicted ? `R${run.slice(1)} to see why.`
      : this.done.ran ? 'Write your prediction to see why.' : `Predict, then ${run}. The reason opens after that.`;
  }
}

customElements.get('break-it') || customElements.define('break-it', BreakIt);

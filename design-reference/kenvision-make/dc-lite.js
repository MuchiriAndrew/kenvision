/* dc-lite: tiny runtime for the Kenvision prototype pages.
   Supports the subset the pages use: {{path}} holes in text and attributes,
   <sc-for list as>, <sc-if value>, onClick="{{fn}}" handlers, and a
   `class Component extends DCLogic` with state / setState / renderVals(). */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const next = typeof patch === 'function' ? patch(this.state) : patch;
      this.state = Object.assign({}, this.state, next);
      if (this.__render) this.__render();
    }
    forceUpdate() { if (this.__render) this.__render(); }
    renderVals() { return {}; }
  }
  window.DCLogic = DCLogic;

  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  const EVENTS = { onclick: 'click', onchange: 'change', oninput: 'input', onsubmit: 'submit' };

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^'.*'$|^".*"$/.test(path)) return path.slice(1, -1);
    let cur = scope;
    for (const part of path.split('.')) {
      if (cur == null) return undefined;
      cur = cur[part];
    }
    return cur;
  }

  function interp(str, scope) {
    return str.replace(HOLE, (_, p) => { const v = lookup(scope, p); return v == null ? '' : String(v); });
  }

  function renderNodes(nodes, scope, out) {
    for (const n of nodes) renderNode(n, scope, out);
  }

  function renderNode(node, scope, out) {
    if (node.nodeType === Node.TEXT_NODE) {
      out.appendChild(document.createTextNode(interp(node.nodeValue, scope)));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName.toLowerCase();

    if (tag === 'sc-for') {
      const m = WHOLE.exec(node.getAttribute('list') || '');
      const list = m ? lookup(scope, m[1]) : null;
      const as = node.getAttribute('as') || 'item';
      (Array.isArray(list) ? list : []).forEach((item, i) => {
        const child = Object.create(scope);
        child[as] = item; child.$index = i;
        renderNodes(node.childNodes, child, out);
      });
      return;
    }
    if (tag === 'sc-if') {
      const m = WHOLE.exec(node.getAttribute('value') || '');
      if (m && lookup(scope, m[1])) renderNodes(node.childNodes, scope, out);
      return;
    }

    const el = node.namespaceURI === 'http://www.w3.org/1999/xhtml'
      ? document.createElement(node.localName)
      : document.createElementNS(node.namespaceURI, node.localName);
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name, val = attr.value;
      const ev = EVENTS[name.toLowerCase()];
      const whole = WHOLE.exec(val);
      if (ev) {
        const fn = whole ? lookup(scope, whole[1]) : null;
        if (typeof fn === 'function') el.addEventListener(ev, (e) => { if (ev === 'submit') e.preventDefault(); fn(e); });
        continue;
      }
      if (whole) {
        const v = lookup(scope, whole[1]);
        if (name === 'disabled' || name === 'checked' || name === 'readonly') { if (v) el.setAttribute(name, ''); continue; }
        if (v === false || v == null) continue;
        el.setAttribute(name, v === true ? '' : String(v));
      } else {
        el.setAttribute(name, val.indexOf('{{') >= 0 ? interp(val, scope) : val);
      }
    }
    const kids = node.content ? node.content.childNodes : node.childNodes;
    renderNodes(kids, scope, el);
    out.appendChild(el);
  }

  function boot() {
    const tpl = document.getElementById('dc-template');
    const mount = document.getElementById('dc-root');
    if (!tpl || !mount) return;
    const script = document.querySelector('script[type="text/x-dc"]');
    let props = {};
    if (script && script.dataset.props) {
      try {
        const spec = JSON.parse(script.dataset.props);
        for (const k of Object.keys(spec)) if (k[0] !== '$' && spec[k] && 'default' in spec[k]) props[k] = spec[k].default;
      } catch (e) { /* ignore malformed props */ }
    }
    let Component = DCLogic;
    if (script) {
      try { Component = new Function('DCLogic', script.textContent + '\n;return Component;')(DCLogic); }
      catch (e) { console.error('dc-lite: component script failed', e); }
    }
    const inst = new Component(props);
    if (!inst.state) inst.state = {};
    inst.__render = () => {
      const frag = document.createDocumentFragment();
      renderNodes(tpl.content.childNodes, Object.assign({}, inst.renderVals() || {}), frag);
      mount.replaceChildren(frag);
      mount.dispatchEvent(new CustomEvent('dc:render'));
    };
    inst.__render();
    if (typeof inst.componentDidMount === 'function') inst.componentDidMount();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

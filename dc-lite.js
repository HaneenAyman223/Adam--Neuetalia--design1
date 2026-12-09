/* dc-lite: tiny runtime that renders the Adam Neuetalia design pages as a static site.
   Supports {{holes}}, <sc-for>, <sc-if>, <dc-import>, on* events and component state. */
(function () {
  'use strict';
  var registry = {};

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var patch = typeof p === 'function' ? p(this.state, this.props) : p;
    this.state = Object.assign({}, this.state, patch);
    if (this.__render) this.__render();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };
  DCLogic.prototype.renderVals = function () { return {}; };
  window.DCLogic = DCLogic;

  window.DC = {
    register: function (name, factory, defaults) {
      registry[name] = { factory: factory, defaults: defaults || {}, cls: null };
    }
  };

  function getClass(name) {
    var r = registry[name];
    if (!r) throw new Error('dc-lite: unknown component ' + name);
    if (!r.cls) r.cls = r.factory(DCLogic);
    return r;
  }

  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var ANY = /\{\{\s*([^}]+?)\s*\}\}/g;

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function str(v) { return v == null ? '' : String(v); }
  function interp(text, scope) { return text.replace(ANY, function (_, p) { return str(lookup(scope, p)); }); }
  function attrVal(raw, scope) {
    var m = raw.match(WHOLE);
    if (m) return lookup(scope, m[1]);
    return raw.indexOf('{{') >= 0 ? interp(raw, scope) : raw;
  }
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }
  function coerce(v) { return (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v)) ? Number(v) : v; }

  function Instance(name, props) {
    var r = getClass(name);
    this.name = name;
    this.tpl = document.getElementById('dc-tpl-' + name);
    var p = Object.assign({}, r.defaults, props);
    this.logic = new r.cls(p);
    this.logic.props = p;
    this.children = {};
    this.host = document.createElement('div');
    this.host.style.display = 'contents';
    var self = this;
    this.logic.__render = function () { self.render(); };
  }
  Instance.prototype.setProps = function (props) {
    var r = registry[this.name];
    this.logic.props = Object.assign({}, r.defaults, props);
  };
  Instance.prototype.render = function () {
    var vals = this.logic.renderVals() || {};
    // remember focus and caret inside this component
    var active = document.activeElement, focusKey = null, selS = null, selE = null;
    if (active && this.host.contains(active) && active.__dcKey != null) {
      focusKey = active.__dcKey;
      try { selS = active.selectionStart; selE = active.selectionEnd; } catch (e) {}
    }
    this.counter = 0;
    this.importCount = 0;
    var frag = document.createDocumentFragment();
    var nodes = this.tpl.content.childNodes;
    for (var i = 0; i < nodes.length; i++) this.build(nodes[i], vals, frag);
    this.host.textContent = '';
    this.host.appendChild(frag);
    if (focusKey != null) {
      var all = this.host.querySelectorAll('input,textarea,select,button');
      for (var j = 0; j < all.length; j++) {
        if (all[j].__dcKey === focusKey) {
          all[j].focus();
          try { if (selS != null) all[j].setSelectionRange(selS, selE); } catch (e) {}
          break;
        }
      }
    }
    if (!this.mounted) {
      this.mounted = true;
      if (this.logic.componentDidMount) this.logic.componentDidMount();
    }
  };
  Instance.prototype.build = function (node, scope, parent) {
    if (node.nodeType === 3) {
      parent.appendChild(document.createTextNode(node.nodeValue.indexOf('{{') >= 0 ? interp(node.nodeValue, scope) : node.nodeValue));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase();
    var i, kids = node.childNodes;
    if (tag === 'sc-if') {
      if (attrVal(node.getAttribute('value') || '', scope)) for (i = 0; i < kids.length; i++) this.build(kids[i], scope, parent);
      return;
    }
    if (tag === 'sc-for') {
      var list = attrVal(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      for (var k = 0; k < list.length; k++) {
        var sub = Object.create(scope);
        sub[as] = list[k];
        sub.$index = k;
        for (i = 0; i < kids.length; i++) this.build(kids[i], sub, parent);
      }
      return;
    }
    if (tag === 'dc-import') {
      var name = node.getAttribute('name');
      var props = {};
      for (i = 0; i < node.attributes.length; i++) {
        var a = node.attributes[i];
        if (a.name === 'name' || a.name.indexOf('hint-') === 0) continue;
        props[camel(a.name)] = coerce(attrVal(a.value, scope));
      }
      var key = name + '#' + (this.importCount++);
      var child = this.children[key];
      if (!child) { child = this.children[key] = new Instance(name, props); }
      else child.setProps(props);
      child.render();
      parent.appendChild(child.host);
      return;
    }
    var el = node.namespaceURI === 'http://www.w3.org/2000/svg'
      ? document.createElementNS(node.namespaceURI, node.tagName)
      : document.createElement(tag);
    for (i = 0; i < node.attributes.length; i++) {
      var at = node.attributes[i];
      var an = at.name;
      if (an.indexOf('hint-') === 0) continue;
      if (/^on[a-z]+$/i.test(an)) {
        var fn = attrVal(at.value, scope);
        if (typeof fn === 'function') {
          var ev = an.slice(2).toLowerCase();
          if (ev === 'change' && (tag === 'input' || tag === 'textarea')) ev = 'input';
          el.addEventListener(ev, fn);
        }
        continue;
      }
      var v = attrVal(at.value, scope);
      if (an === 'value' && (tag === 'input' || tag === 'textarea')) { el.value = str(v); el.setAttribute('value', str(v)); continue; }
      if (v === false || v == null) continue;
      if (v === true) v = '';
      el.setAttribute(an, typeof v === 'string' ? v : String(v));
    }
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') el.__dcKey = this.counter++;
    var target = tag === 'template' ? el.content : el;
    for (i = 0; i < kids.length; i++) this.build(kids[i], scope, target);
    parent.appendChild(el);
  };

  window.DC.mount = function (name, rootSel) {
    var inst = new Instance(name, {});
    var root = document.querySelector(rootSel || '#app');
    root.appendChild(inst.host);
    inst.render();
  };
})();

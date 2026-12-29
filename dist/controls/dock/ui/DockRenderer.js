// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { normalizeGrowWeights } from '../interaction/resizeMath.js';
import { TabBar } from './TabBar.js';
import { AutoHideBar } from './AutoHideBar.js';
import { createIcon } from './Icons.js';
/**
 * Builds the docking DOM from the layout tree.
 *
 * The renderer never owns model state. It is intentionally disposable: a full
 * render is safe because panel content elements live in the manager's cache and
 * are moved (never cloned) between wrappers.
 */
export class DockRenderer {
    constructor(manager) {
        this.manager = manager;
        this.root = null;
        this.workspace = null;
        this.layoutEl = null;
        this.guideLayer = null;
        this.flyoutHost = null;
        this.floatLayer = null;
        this.dragGhost = null;
        this.autoHideBars = {};
        this._tabBars = [];
        this._pendingSplitters = [];
        this._groupElements = new Map();
    }
    mount(container) {
        const root = document.createElement('div');
        root.className = 'dock-root';
        root.dir = this.manager.direction;
        root.tabIndex = -1;
        root.style.setProperty('--dock-anim-duration', `${this.manager.options.animationDuration}ms`);
        root.style.setProperty('--dock-flyout-width', `${this.manager.options.flyoutSize}px`);
        root.style.setProperty('--dock-flyout-height', `${this.manager.options.flyoutHeight}px`);
        const workspace = document.createElement('div');
        workspace.className = 'dock-workspace';
        const layout = document.createElement('div');
        layout.className = 'dock-layout';
        const topBar = document.createElement('div');
        const leftBar = document.createElement('div');
        const rightBar = document.createElement('div');
        const bottomBar = document.createElement('div');
        this.autoHideBars = {
            top: new AutoHideBar(this.manager, 'top', topBar),
            left: new AutoHideBar(this.manager, 'left', leftBar),
            right: new AutoHideBar(this.manager, 'right', rightBar),
            bottom: new AutoHideBar(this.manager, 'bottom', bottomBar),
        };
        const guideLayer = document.createElement('div');
        guideLayer.className = 'dock-guide-layer';
        guideLayer.setAttribute('aria-hidden', 'true');
        const flyoutHost = document.createElement('div');
        flyoutHost.className = 'dock-flyout-host';
        workspace.append(topBar, leftBar, layout, rightBar, bottomBar, guideLayer, flyoutHost);
        const floatLayer = document.createElement('div');
        floatLayer.className = 'dock-float-layer';
        const dragGhost = document.createElement('div');
        dragGhost.className = 'dock-drag-ghost';
        dragGhost.hidden = true;
        const menuHost = document.createElement('div');
        menuHost.className = 'dock-menu-host';
        root.append(workspace, floatLayer, dragGhost, menuHost);
        container.appendChild(root);
        this.root = root;
        this.workspace = workspace;
        this.layoutEl = layout;
        this.guideLayer = guideLayer;
        this.flyoutHost = flyoutHost;
        this.floatLayer = floatLayer;
        this.dragGhost = dragGhost;
        this.menuHost = menuHost;
        return this;
    }
    render() {
        if (!this.layoutEl)
            return;
        for (const tabBar of this._tabBars)
            tabBar.destroy();
        this._tabBars = [];
        this._pendingSplitters = [];
        this._groupElements.clear();
        this.layoutEl.replaceChildren();
        const treeRoot = this.manager.layout.root;
        const rendered = treeRoot ? this.#renderNode(treeRoot) : null;
        if (rendered)
            this.layoutEl.appendChild(rendered);
        for (const binding of this._pendingSplitters) {
            this.manager.resizeManager.attach(binding.el, binding.data);
        }
        this._pendingSplitters = [];
        this.renderAutoHideBars();
    }
    renderAutoHideBars() {
        const entries = this.manager._getAutoHideEntries();
        for (const side of ['top', 'left', 'right', 'bottom']) {
            this.autoHideBars[side]?.render(entries.filter((entry) => entry.side === side));
        }
    }
    refreshAutoHideActive() {
        for (const bar of Object.values(this.autoHideBars))
            bar?.refreshActive();
    }
    #renderNode(node) {
        if (!node)
            return null;
        if (node.type === 'group') {
            if (node.kind === 'tool' && node.panels.length === 0)
                return null;
            return this.#renderGroup(node);
        }
        const visible = [];
        for (let index = 0; index < node.children.length; index += 1) {
            const child = node.children[index];
            const childEl = this.#renderNode(child);
            if (!childEl)
                continue;
            visible.push({ child, childEl, index });
        }
        if (visible.length === 0)
            return null;
        if (visible.length === 1)
            return visible[0].childEl;
        const splitEl = document.createElement('div');
        splitEl.className = `dock-split dock-split--${node.direction}`;
        splitEl.dataset.nodeId = node.id;
        // Flex-grow only distributes the *full* free space when the grow factors
        // sum to at least 1 (CSS Flexbox §9.7). Stored sizes are relative weights
        // that may sum to less than one, and a drag freezes some siblings to a
        // fixed basis, so scale the visible weights to a constant total.
        const grow = normalizeGrowWeights(visible.map((entry) => node.sizes[entry.index]));
        const wrappers = [];
        for (let i = 0; i < visible.length; i += 1) {
            const entry = visible[i];
            const wrapper = document.createElement('div');
            wrapper.className = 'dock-node';
            wrapper.dataset.nodeId = entry.child.id;
            wrapper.style.flex = `${grow[i]} 1 0px`;
            wrapper.appendChild(entry.childEl);
            splitEl.appendChild(wrapper);
            wrappers.push(wrapper);
        }
        for (let i = 0; i < visible.length - 1; i += 1) {
            const splitter = document.createElement('div');
            splitter.className = `dock-splitter dock-splitter--${node.direction === 'horizontal' ? 'col' : 'row'}`;
            splitter.dataset.splitId = node.id;
            splitEl.insertBefore(splitter, wrappers[i + 1]);
            this._pendingSplitters.push({
                el: splitter,
                data: {
                    split: node,
                    beforeIndex: visible[i].index,
                    afterIndex: visible[i + 1].index,
                    beforeEl: wrappers[i],
                    afterEl: wrappers[i + 1],
                },
            });
        }
        return splitEl;
    }
    #renderGroup(group) {
        const isDocument = group.kind === 'document';
        const groupEl = document.createElement('div');
        groupEl.className = `dock-group ${isDocument ? 'dock-group--document' : 'dock-group--tool'}`;
        groupEl.dataset.groupId = group.id;
        const constraints = this.manager.layout.getGroupConstraints(group);
        // Cap the minimum at the wrapper size: when the workspace is narrower than
        // the sum of all panel minimums, a hard min-width would push the group past
        // its parent and make the last splitter appear detached.
        groupEl.style.minWidth = `min(${constraints.minWidth}px, 100%)`;
        groupEl.style.minHeight = `min(${constraints.minHeight}px, 100%)`;
        if (Number.isFinite(constraints.maxWidth))
            groupEl.style.maxWidth = `${constraints.maxWidth}px`;
        if (Number.isFinite(constraints.maxHeight))
            groupEl.style.maxHeight = `${constraints.maxHeight}px`;
        const tabBar = new TabBar({ manager: this.manager, group });
        const header = tabBar.render();
        this._tabBars.push(tabBar);
        const body = document.createElement('div');
        body.className = 'dock-group-body';
        body.id = `dock-group-body-${group.id}`;
        body.setAttribute('role', 'tabpanel');
        body.dataset.groupId = group.id;
        const active = group.activePanel;
        if (active) {
            const content = document.createElement('div');
            content.className = 'dock-panel-content';
            content.dataset.panelId = active.id;
            this.manager._mountPanelContent(content, active);
            body.appendChild(content);
        }
        else if (isDocument) {
            body.appendChild(this.#createEmptyDocumentState());
        }
        else {
            return null;
        }
        groupEl.append(header, body);
        group.element = groupEl;
        this._groupElements.set(group.id, groupEl);
        return groupEl;
    }
    #createEmptyDocumentState() {
        const empty = document.createElement('div');
        empty.className = 'dock-empty-documents';
        const icon = createIcon('document', 44, 'dock-empty-icon');
        const title = document.createElement('h2');
        title.textContent = 'No documents open';
        const text = document.createElement('p');
        text.textContent = 'Open a file from Solution Explorer or use the Add Document action.';
        const hints = document.createElement('div');
        hints.className = 'dock-empty-hints';
        for (const hint of ['Drag tabs to arrange', 'Double-click a tab to float', 'Ctrl+W closes the active tab']) {
            const chip = document.createElement('span');
            chip.textContent = hint;
            hints.appendChild(chip);
        }
        empty.append(icon, title, text, hints);
        return empty;
    }
    /* ------------------------------------------------------------------ */
    /* Hit testing / geometry                                              */
    /* ------------------------------------------------------------------ */
    getLayoutRect() {
        return this.layoutEl?.getBoundingClientRect() ?? null;
    }
    getWorkspaceRect() {
        return this.workspace?.getBoundingClientRect() ?? null;
    }
    getGroupRects() {
        const layoutRect = this.getWorkspaceRect();
        if (!layoutRect)
            return [];
        const result = [];
        for (const group of this.manager.layout.getAllGroups()) {
            const el = group.element;
            if (!el || !el.isConnected)
                continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 1 || rect.height < 1)
                continue;
            result.push({
                group,
                element: el,
                rect: {
                    left: rect.left - layoutRect.left,
                    top: rect.top - layoutRect.top,
                    width: rect.width,
                    height: rect.height,
                    absolute: rect,
                },
            });
        }
        return result;
    }
    getTabBarRects() {
        const workspaceRect = this.getWorkspaceRect();
        if (!workspaceRect)
            return [];
        const result = [];
        for (const group of this.manager.layout.getAllGroups()) {
            const el = group.tabBarElement;
            if (!el || !el.isConnected)
                continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 1)
                continue;
            const tabs = [...el.querySelectorAll('.dock-tab')].map((tab) => {
                const tabRect = tab.getBoundingClientRect();
                return { id: tab.dataset.panelId, left: tabRect.left, right: tabRect.right, width: tabRect.width };
            });
            result.push({
                group,
                element: el,
                rect: {
                    left: rect.left - workspaceRect.left,
                    top: rect.top - workspaceRect.top,
                    width: rect.width,
                    height: rect.height,
                    absolute: rect,
                },
                tabsAbsolute: tabs,
            });
        }
        return result;
    }
    /* ------------------------------------------------------------------ */
    /* Drag ghost                                                          */
    /* ------------------------------------------------------------------ */
    showDragGhost(panel, x, y) {
        if (!this.dragGhost)
            return;
        const ghost = this.dragGhost;
        ghost.replaceChildren();
        ghost.className = `dock-drag-ghost${panel.kind === 'document' ? ' is-document' : ''}`;
        ghost.append(createIcon(panel.icon || (panel.kind === 'document' ? 'document' : 'panel'), 14, 'dock-drag-ghost-icon'));
        const title = document.createElement('span');
        title.className = 'dock-drag-ghost-title';
        title.dir = 'auto';
        title.textContent = panel.title;
        ghost.appendChild(title);
        ghost.hidden = false;
        this.updateDragGhost(x, y);
    }
    updateDragGhost(x, y, { floating = false, invalid = false } = {}) {
        if (!this.dragGhost || this.dragGhost.hidden)
            return;
        this.dragGhost.style.transform = `translate3d(${x + 14}px, ${y + 16}px, 0)`;
        this.dragGhost.classList.toggle('is-floating', floating);
        this.dragGhost.classList.toggle('is-invalid', invalid);
    }
    hideDragGhost() {
        if (!this.dragGhost)
            return;
        this.dragGhost.hidden = true;
        this.dragGhost.classList.remove('is-floating', 'is-invalid');
    }
    destroy() {
        for (const tabBar of this._tabBars)
            tabBar.destroy();
        this._tabBars = [];
        this._groupElements.clear();
        this._pendingSplitters = [];
        this.root?.remove();
        this.root = null;
        this.workspace = null;
        this.layoutEl = null;
        this.guideLayer = null;
        this.flyoutHost = null;
        this.floatLayer = null;
        this.dragGhost = null;
        this.autoHideBars = {};
    }
}
//# sourceMappingURL=DockRenderer.js.map
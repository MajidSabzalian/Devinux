// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { SplitNode } from './SplitNode.js';
import { DockContainer } from '../core/DockContainer.js';
import { DocumentContainer } from '../core/DocumentContainer.js';
const REGIONS = ['top', 'left', 'center', 'right', 'bottom'];
const DEFAULT_SIZES = {
    top: 0.22,
    body: 1,
    bottom: 0.3,
    left: 0.26,
    center: 1,
    right: 0.26,
};
/**
 * Owns the docking tree and every structural mutation.
 *
 * The tree is deliberately not five independent region elements: it is a
 * regular split/group tree. The initial five-region IDE layout is simply the
 * starting tree built by createInitialLayout().
 */
export class LayoutEngine {
    constructor({ createToolContainer = (options) => new DockContainer(options), createDocumentContainer = (options) => new DocumentContainer(options), initialSizes = {}, } = {}) {
        this.createToolContainer = createToolContainer;
        this.createDocumentContainer = createDocumentContainer;
        this.sizes = { ...DEFAULT_SIZES, ...initialSizes };
        /** @type {SplitNode|null} */
        this.root = null;
        /** @type {SplitNode|null} */
        this.body = null;
        /** @type {Record<string, import('./LayoutNode.js').LayoutNode>} */
        this.regions = { top: null, left: null, center: null, right: null, bottom: null };
        this.activeGroups = new Map();
        /** @type {import('./PanelGroup.js').PanelGroup|null} */
        this.activeDocumentGroup = null;
        this.allowToolCenter = false;
    }
    /* ------------------------------------------------------------------ */
    /* Construction                                                        */
    /* ------------------------------------------------------------------ */
    createInitialLayout() {
        const top = this.createToolContainer({ id: 'dock-top', region: 'top', kind: 'tool' });
        const left = this.createToolContainer({ id: 'dock-left', region: 'left', kind: 'tool' });
        const right = this.createToolContainer({ id: 'dock-right', region: 'right', kind: 'tool' });
        const bottom = this.createToolContainer({ id: 'dock-bottom', region: 'bottom', kind: 'tool' });
        const center = this.createDocumentContainer({ id: 'dock-center', region: 'center', kind: 'document' });
        const body = new SplitNode({
            id: 'dock-body',
            direction: 'horizontal',
            region: 'none',
            children: [left, center, right],
            sizes: [this.sizes.left, this.sizes.center, this.sizes.right],
        });
        body.isStructural = true;
        const root = new SplitNode({
            id: 'dock-root',
            direction: 'vertical',
            region: 'none',
            children: [top, body, bottom],
            sizes: [this.sizes.top, this.sizes.body, this.sizes.bottom],
        });
        root.isStructural = true;
        this.root = root;
        this.body = body;
        this.regions = { top, left, center, right, bottom };
        this.activeDocumentGroup = center;
        this.activeGroups.set('center', center);
        for (const region of ['top', 'left', 'right', 'bottom']) {
            this.activeGroups.set(region, this.regions[region]);
        }
        return root;
    }
    setTree(root, regions, body = null) {
        if (!root)
            throw new Error('Cannot restore an empty layout tree.');
        this.root = root;
        this.regions = { ...regions };
        this.body = body || regions.center?.parent || null;
        if (this.body)
            this.body.isStructural = true;
        this.root.isStructural = true;
        this.activeDocumentGroup = this.#firstGroup('center');
        this.activeGroups.clear();
        for (const region of REGIONS) {
            const group = this.#firstGroup(region);
            if (group)
                this.activeGroups.set(region, group);
        }
        this.normalizeAllRegions();
        this.activeDocumentGroup = this.#firstGroup('center');
    }
    #toolContainer(region) {
        return this.createToolContainer({ region, kind: 'tool' });
    }
    #documentContainer(region) {
        return this.createDocumentContainer({ region: 'center', kind: 'document' });
    }
    #createPlaceholder(region) {
        return region === 'center' ? this.#documentContainer(region) : this.#toolContainer(region);
    }
    /* ------------------------------------------------------------------ */
    /* Queries                                                             */
    /* ------------------------------------------------------------------ */
    getRegionRoot(region) {
        return this.regions[region] ?? null;
    }
    isAttached(node) {
        return Boolean(node && this.root && node.root === this.root);
    }
    getAllGroups(region = null) {
        const groups = [];
        if (!this.root)
            return groups;
        this.root.walk((node) => {
            if (node.type === 'group' && (!region || node.region === region))
                groups.push(node);
        });
        return groups;
    }
    getAllPanels() {
        return this.getAllGroups().flatMap((group) => group.panels);
    }
    findNodeById(id) {
        let result = null;
        this.root?.walk((node) => {
            if (node.id === id)
                result = node;
        });
        return result;
    }
    findGroupOf(panel) {
        if (panel?.parentGroup && this.isAttached(panel.parentGroup))
            return panel.parentGroup;
        return this.getAllGroups().find((group) => group.panels.includes(panel)) ?? null;
    }
    #firstGroup(region) {
        return this.getAllGroups(region)[0] ?? null;
    }
    getPreferredGroup(region) {
        if (region === 'center') {
            if (this.activeDocumentGroup && this.isAttached(this.activeDocumentGroup) && this.activeDocumentGroup.region === 'center') {
                return this.activeDocumentGroup;
            }
            return this.getAllGroups('center').find((group) => group.panels.length > 0) ?? this.#firstGroup('center');
        }
        const remembered = this.activeGroups.get(region);
        if (remembered && this.isAttached(remembered) && remembered.region === region)
            return remembered;
        return (this.getAllGroups(region).find((group) => group.panels.length > 0) ??
            this.#firstGroup(region) ??
            null);
    }
    noteActiveGroup(group) {
        if (!group)
            return;
        this.activeGroups.set(group.region, group);
        if (group.region === 'center')
            this.activeDocumentGroup = group;
    }
    /* ------------------------------------------------------------------ */
    /* Docking                                                             */
    /* ------------------------------------------------------------------ */
    validatePlacement(panel, region) {
        if (!panel)
            throw new Error('A panel is required.');
        if (panel.kind === 'document') {
            if (region !== 'center')
                throw new Error('Documents can only be docked in the center document area.');
        }
        else if (region === 'center' && !this.allowToolCenter) {
            throw new Error('Tool panels cannot be docked into the document area.');
        }
        if (!panel.allowsRegion(region)) {
            throw new Error(`Panel "${panel.id}" does not allow docking to the ${region} region.`);
        }
    }
    dockToRegion(panel, region) {
        this.validatePlacement(panel, region);
        let targetGroup = this.getPreferredGroup(region);
        if (!targetGroup) {
            this.#ensureRegion(region);
            targetGroup = this.getPreferredGroup(region);
        }
        if (!targetGroup)
            throw new Error(`The ${region} region is not available.`);
        return this.movePanelToGroup(panel, targetGroup);
    }
    /**
     * Dock relative to an existing group.
     * @param {import('../core/DockPanel.js').DockPanel} panel
     * @param {import('./PanelGroup.js').PanelGroup} targetGroup
     * @param {'left'|'right'|'top'|'bottom'|'center'} position
     */
    dockRelative(panel, targetGroup, position = 'center') {
        if (!targetGroup || targetGroup.type !== 'group')
            throw new Error('A target group is required.');
        if (!this.isAttached(targetGroup))
            throw new Error('The target group is not part of the layout.');
        if (!this.validateGroupForPanel(panel, targetGroup)) {
            throw new Error('The panel cannot be docked into that group.');
        }
        if (position === 'center') {
            return this.movePanelToGroup(panel, targetGroup, Number.MAX_SAFE_INTEGER);
        }
        const horizontal = position === 'left' || position === 'right';
        const before = position === 'left' || position === 'top';
        if (!['left', 'right', 'top', 'bottom'].includes(position)) {
            throw new Error(`Invalid dock position "${position}".`);
        }
        if (!panel.allowsRegion(targetGroup.region)) {
            throw new Error(`Panel "${panel.id}" cannot split the ${targetGroup.region} region on the ${position}.`);
        }
        const sourceGroup = this.findGroupOf(panel);
        // Splitting a group around its own single panel would produce an empty group.
        if (sourceGroup === targetGroup && targetGroup.panels.length <= 1) {
            return targetGroup;
        }
        if (sourceGroup)
            this.removePanel(panel, { prune: true });
        // Re-fetch: pruning may have collapsed ancestors.
        targetGroup = this.findGroupOf(targetGroup.panels[0] ?? panel) ?? targetGroup;
        if (!this.isAttached(targetGroup)) {
            throw new Error('The target group was removed while moving the panel.');
        }
        const newGroup = targetGroup.kind === 'document'
            ? this.#documentContainer('center')
            : this.#toolContainer(targetGroup.region);
        newGroup.region = targetGroup.region;
        newGroup.addPanel(panel);
        const direction = horizontal ? 'horizontal' : 'vertical';
        const parent = targetGroup.parent;
        if (parent && parent !== this.root && parent !== this.body && parent.direction === direction) {
            const index = parent.children.indexOf(targetGroup);
            const size = parent.sizes[index];
            const half = Math.max(0.01, size / 2);
            parent.sizes[index] = half;
            parent.addChild(newGroup, half, before ? index : index + 1);
        }
        else {
            const split = new SplitNode({ direction, region: targetGroup.region });
            const parentNode = targetGroup.parent;
            const index = parentNode ? parentNode.children.indexOf(targetGroup) : -1;
            const size = parentNode ? parentNode.sizes[index] : 1;
            if (parentNode) {
                parentNode.removeChild(targetGroup);
            }
            else if (targetGroup === this.root) {
                this.root = null;
            }
            if (before) {
                split.addChild(newGroup, 1);
                split.addChild(targetGroup, 1);
            }
            else {
                split.addChild(targetGroup, 1);
                split.addChild(newGroup, 1);
            }
            if (parentNode) {
                parentNode.addChild(split, size, index);
            }
            else {
                this.root = split;
            }
            if (this.regions[targetGroup.region] === targetGroup) {
                this.regions[targetGroup.region] = split;
            }
        }
        newGroup.setActive(panel);
        this.noteActiveGroup(newGroup);
        panel.lastRegion = targetGroup.region;
        panel.setState('docked');
        panel.pinned = true;
        this.#pruneRegion(targetGroup.region);
        return newGroup;
    }
    movePanelToGroup(panel, targetGroup, index = Number.MAX_SAFE_INTEGER) {
        if (!targetGroup || targetGroup.type !== 'group')
            throw new Error('A target group is required.');
        if (!this.isAttached(targetGroup))
            throw new Error('The target group is not part of the layout.');
        if (!this.validateGroupForPanel(panel, targetGroup)) {
            throw new Error('The panel cannot be docked into that group.');
        }
        const sourceGroup = this.findGroupOf(panel);
        const region = targetGroup.region;
        if (sourceGroup === targetGroup) {
            targetGroup.addPanel(panel, index);
            targetGroup.setActive(panel);
            this.noteActiveGroup(targetGroup);
            panel.lastRegion = region;
            panel.setState('docked');
            return targetGroup;
        }
        if (sourceGroup)
            this.removePanel(panel, { prune: true });
        if (!this.isAttached(targetGroup)) {
            throw new Error('The target group was removed while moving the panel.');
        }
        targetGroup.addPanel(panel, index);
        targetGroup.setActive(panel);
        this.noteActiveGroup(targetGroup);
        panel.lastRegion = region;
        panel.setState('docked');
        this.#pruneRegion(region);
        return targetGroup;
    }
    validateGroupForPanel(panel, group) {
        if (!panel || !group)
            return false;
        return panel.kind === 'document' ? group.kind === 'document' : group.kind === 'tool';
    }
    /** Remove a panel from the tree. Returns the group it came from. */
    removePanel(panel, { prune = true } = {}) {
        const group = this.findGroupOf(panel);
        if (!group)
            return null;
        group.removePanel(panel);
        if (prune)
            this.#pruneRegion(group.region);
        return group;
    }
    /** Reorder a tab within its current group. */
    reorderPanel(panel, index) {
        const group = this.findGroupOf(panel);
        if (!group)
            return false;
        group.addPanel(panel, index);
        group.setActive(panel);
        this.noteActiveGroup(group);
        return true;
    }
    /* ------------------------------------------------------------------ */
    /* Pruning / empty-region handling                                     */
    /* ------------------------------------------------------------------ */
    #pruneRegion(region) {
        const rootNode = this.regions[region];
        if (!rootNode || !this.isAttached(rootNode))
            return;
        const pruned = this.#pruneNode(rootNode, true);
        if (pruned !== rootNode) {
            const parent = rootNode.parent;
            if (parent) {
                parent.replaceChild(rootNode, pruned);
            }
            else {
                this.root = pruned;
            }
            this.regions[region] = pruned;
            pruned.region = region;
            if (region === 'center')
                this.activeDocumentGroup = pruned.type === 'group' ? pruned : this.#firstGroup('center');
            const remembered = this.activeGroups.get(region);
            if (!remembered || !this.isAttached(remembered)) {
                const replacement = this.#firstGroup(region);
                if (replacement)
                    this.activeGroups.set(region, replacement);
            }
        }
    }
    #pruneNode(node, isRoot) {
        if (node.type === 'group') {
            if (node.panels.length === 0 && !isRoot) {
                node.parent = null;
                return null;
            }
            return node;
        }
        if (node.type !== 'split')
            return node;
        const children = [];
        const sizes = [];
        for (let i = 0; i < node.children.length; i += 1) {
            const child = node.children[i];
            const pruned = this.#pruneNode(child, false);
            if (pruned) {
                children.push(pruned);
                sizes.push(node.sizes[i] ?? 1);
            }
        }
        node.children = children;
        node.sizes = sizes;
        for (const child of children)
            child.parent = node;
        if (children.length === 0) {
            if (!isRoot) {
                node.parent = null;
                return null;
            }
            const placeholder = this.#createPlaceholder(node.region);
            placeholder.parent = node.parent;
            return placeholder;
        }
        if (children.length === 1) {
            const only = children[0];
            only.parent = null;
            return only;
        }
        return node;
    }
    normalizeAllRegions() {
        for (const region of REGIONS)
            this.#pruneRegion(region);
    }
    #ensureRegion(region) {
        if (this.regions[region] && this.isAttached(this.regions[region]))
            return this.regions[region];
        if (!this.root)
            this.createInitialLayout();
        const placeholder = this.#createPlaceholder(region);
        if (region === 'top') {
            this.root.addChild(placeholder, this.sizes.top, 0);
        }
        else if (region === 'bottom') {
            this.root.addChild(placeholder, this.sizes.bottom);
        }
        else if (region === 'left') {
            this.body.addChild(placeholder, this.sizes.left, 0);
        }
        else if (region === 'right') {
            this.body.addChild(placeholder, this.sizes.right);
        }
        else if (region === 'center') {
            this.body.addChild(placeholder, this.sizes.center, 1);
        }
        this.regions[region] = placeholder;
        this.activeGroups.set(region, placeholder);
        return placeholder;
    }
    /* ------------------------------------------------------------------ */
    /* Sizing                                                              */
    /* ------------------------------------------------------------------ */
    /** Update a split's adjacent weights after a pointer resize. */
    setSplitSizes(split, sizes) {
        if (!split || split.type !== 'split' || !Array.isArray(sizes))
            return;
        if (sizes.length !== split.children.length)
            return;
        split.sizes = sizes.map((size) => (Number.isFinite(size) && size > 0 ? size : 0.01));
    }
    /** Reset a split to equal proportions (used by double-clicking a splitter). */
    equalizeSplit(split) {
        if (!split)
            return;
        split.sizes = split.children.map(() => 1);
    }
    getGroupConstraints(group) {
        return {
            minWidth: group.getMinWidth(),
            minHeight: group.getMinHeight(),
            maxWidth: group.getMaxWidth(),
            maxHeight: group.getMaxHeight(),
        };
    }
    /* ------------------------------------------------------------------ */
    /* Serialization support                                               */
    /* ------------------------------------------------------------------ */
    getRegionRootIds() {
        const result = {};
        for (const region of REGIONS)
            result[region] = this.regions[region]?.id ?? null;
        return result;
    }
    /** Reconnect region references after a deserialize. */
    resolveRegions(ids) {
        const lookup = new Map();
        if (this.root)
            this.root.walk((node) => lookup.set(node.id, node));
        for (const region of REGIONS) {
            const id = ids?.[region];
            const node = id ? lookup.get(id) : null;
            this.regions[region] = node ?? this.#firstGroup(region);
            if (this.regions[region])
                this.regions[region].region = region;
        }
        this.body = this.regions.center?.parent ?? null;
        if (this.body)
            this.body.isStructural = true;
        this.root.isStructural = true;
        this.activeDocumentGroup = this.#firstGroup('center');
        this.activeGroups.clear();
        for (const region of REGIONS) {
            const group = this.#firstGroup(region);
            if (group)
                this.activeGroups.set(region, group);
        }
    }
}
export { REGIONS };
//# sourceMappingURL=LayoutEngine.js.map
// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { SplitNode } from './SplitNode.js';
import { LayoutEngine } from './LayoutEngine.js';
import { DockContainer } from '../core/DockContainer.js';
import { DocumentContainer } from '../core/DocumentContainer.js';
import { DockPanel } from '../core/DockPanel.js';
const VERSION = 1;
const VALID_REGIONS = new Set(['top', 'left', 'center', 'right', 'bottom']);
const VALID_SIDES = new Set(['top', 'left', 'right', 'bottom']);
/**
 * Converts the complete docking state to and from plain JSON.
 *
 * DOM nodes, functions and panel content never enter the serialized document.
 * Layouts reference panels by id; the panel factory reconnects live content.
 */
export class LayoutSerializer {
    constructor({ createToolContainer = (options) => new DockContainer(options), createDocumentContainer = (options) => new DocumentContainer(options), createPanel = (descriptor) => new DockPanel(descriptor), } = {}) {
        this.createToolContainer = createToolContainer;
        this.createDocumentContainer = createDocumentContainer;
        this.createPanel = createPanel;
    }
    /* ------------------------------------------------------------------ */
    /* Serialize                                                           */
    /* ------------------------------------------------------------------ */
    /**
     * @param {object} state
     * @param {import('./LayoutEngine.js').LayoutEngine} state.layout
     * @param {string|null} state.activeDocumentId
     * @param {{panel: import('../core/DockPanel.js').DockPanel, side: string}[]} state.autoHide
     * @param {{panel: import('../core/DockPanel.js').DockPanel, bounds: object, minimized?: boolean, maximized?: boolean}[]} state.floating
     * @param {import('../core/DockPanel.js').DockPanel[]} state.closedPanels
     */
    serialize({ layout, activeDocumentId = null, autoHide = [], floating = [], closedPanels = [] } = {}) {
        if (!layout?.root)
            throw new Error('Cannot serialize a layout without a root.');
        const data = {
            version: VERSION,
            root: this.#serializeNode(layout.root),
            regions: layout.getRegionRootIds(),
            activeDocumentId: activeDocumentId ?? null,
            autoHide: autoHide.map((entry) => ({
                side: entry.side,
                panel: entry.panel.toDescriptor(),
            })),
            floating: floating.map((entry) => ({
                panel: entry.panel.toDescriptor(),
                bounds: {
                    x: finite(entry.bounds?.x, 80),
                    y: finite(entry.bounds?.y, 80),
                    width: finite(entry.bounds?.width, 420),
                    height: finite(entry.bounds?.height, 320),
                },
                minimized: Boolean(entry.minimized),
                maximized: Boolean(entry.maximized),
            })),
            closedPanels: closedPanels.map((panel) => panel.toDescriptor()),
        };
        return data;
    }
    #serializeNode(node) {
        if (node.type === 'split') {
            return {
                type: 'split',
                id: node.id,
                direction: node.direction,
                region: node.region,
                sizes: [...node.sizes],
                children: node.children.map((child) => this.#serializeNode(child)),
            };
        }
        return {
            type: 'group',
            id: node.id,
            kind: node.kind,
            region: node.region,
            activePanelId: node.activePanelId,
            panels: node.panels.map((panel) => panel.toDescriptor()),
        };
    }
    /* ------------------------------------------------------------------ */
    /* Deserialize                                                         */
    /* ------------------------------------------------------------------ */
    /**
     * Parse and validate a layout document.
     * @param {string|object} value
     * @returns {{
     *   layout: import('./LayoutEngine.js').LayoutEngine,
     *   panels: Map<string, import('../core/DockPanel.js').DockPanel>,
     *   activeDocumentId: string|null,
     *   autoHide: {panel: import('../core/DockPanel.js').DockPanel, side: string}[],
     *   floating: {panel: import('../core/DockPanel.js').DockPanel, bounds: object, minimized: boolean, maximized: boolean}[],
     *   closedPanels: import('../core/DockPanel.js').DockPanel[]
     * }}
     */
    deserialize(value) {
        let data = value;
        if (typeof value === 'string') {
            try {
                data = JSON.parse(value);
            }
            catch (error) {
                throw new LayoutSerializationError(`Layout JSON is not valid: ${error.message}`);
            }
        }
        if (!data || typeof data !== 'object')
            throw new LayoutSerializationError('Layout must be an object.');
        if (data.version != null && data.version > VERSION) {
            throw new LayoutSerializationError(`Layout version ${data.version} is not supported.`);
        }
        if (!data.root || typeof data.root !== 'object') {
            throw new LayoutSerializationError('Layout is missing a root node.');
        }
        const panelIds = new Set();
        const nodeIds = new Set();
        const panelMap = new Map();
        let nodeCount = 0;
        const inspectNode = (node, depth = 0) => {
            if (!node || typeof node !== 'object')
                throw new LayoutSerializationError('Invalid layout node.');
            if (depth > 80)
                throw new LayoutSerializationError('Layout tree is too deeply nested.');
            nodeCount += 1;
            if (nodeCount > 5000)
                throw new LayoutSerializationError('Layout contains too many nodes.');
            if (typeof node.id === 'string') {
                if (nodeIds.has(node.id))
                    throw new LayoutSerializationError(`Duplicate node id "${node.id}".`);
                nodeIds.add(node.id);
            }
            if (node.type === 'split') {
                if (node.direction !== 'horizontal' && node.direction !== 'vertical') {
                    throw new LayoutSerializationError('Split node has an invalid direction.');
                }
                if (!Array.isArray(node.children) || node.children.length === 0) {
                    throw new LayoutSerializationError('Split node must have at least one child.');
                }
                node.children.forEach((child) => inspectNode(child, depth + 1));
                return;
            }
            if (node.type !== 'group')
                throw new LayoutSerializationError(`Unknown node type "${node.type}".`);
            const kind = node.kind === 'document' ? 'document' : node.kind === 'tool' ? 'tool' : null;
            if (!kind)
                throw new LayoutSerializationError('Panel group has an invalid kind.');
            if (!Array.isArray(node.panels))
                throw new LayoutSerializationError('Panel group is missing its panels.');
            for (const descriptor of node.panels) {
                if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id) {
                    throw new LayoutSerializationError('Panel is missing a valid id.');
                }
                if (panelIds.has(descriptor.id)) {
                    throw new LayoutSerializationError(`Panel "${descriptor.id}" appears more than once.`);
                }
                panelIds.add(descriptor.id);
                if (kind === 'document' && descriptor.kind === 'tool') {
                    throw new LayoutSerializationError(`Tool panel "${descriptor.id}" is inside a document group.`);
                }
                if (kind === 'tool' && descriptor.kind === 'document') {
                    throw new LayoutSerializationError(`Document "${descriptor.id}" is inside a tool group.`);
                }
            }
        };
        inspectNode(data.root);
        for (const entry of data.autoHide ?? []) {
            const id = entry?.panel?.id;
            if (!id || panelIds.has(id))
                throw new LayoutSerializationError('Invalid or duplicate auto-hide panel.');
            if (!VALID_SIDES.has(entry.side))
                throw new LayoutSerializationError('Auto-hide entry has an invalid side.');
            panelIds.add(id);
        }
        for (const entry of data.floating ?? []) {
            const id = entry?.panel?.id;
            if (!id || panelIds.has(id))
                throw new LayoutSerializationError('Invalid or duplicate floating panel.');
            panelIds.add(id);
        }
        for (const descriptor of data.closedPanels ?? []) {
            const id = descriptor?.id;
            if (!id)
                throw new LayoutSerializationError('Closed panel is missing an id.');
            if (panelIds.has(id))
                throw new LayoutSerializationError(`Closed panel "${id}" is duplicated.`);
            panelIds.add(id);
        }
        const makePanel = (descriptor) => {
            if (panelMap.has(descriptor.id))
                return panelMap.get(descriptor.id);
            const panel = this.createPanel(descriptor);
            if (!panel)
                throw new LayoutSerializationError(`Could not create panel "${descriptor.id}".`);
            panel.applyDescriptor?.(descriptor);
            panelMap.set(panel.id, panel);
            return panel;
        };
        const buildNode = (node) => {
            if (node.type === 'split') {
                const sizes = Array.isArray(node.sizes) ? node.sizes : [];
                const children = node.children.map((child) => buildNode(child));
                const split = new SplitNode({
                    id: node.id,
                    direction: node.direction,
                    region: node.region ?? 'none',
                    children,
                    sizes: children.map((_, index) => sanitizeSize(sizes[index])),
                });
                return split;
            }
            const group = node.kind === 'document'
                ? this.createDocumentContainer({ id: node.id, region: 'center', kind: 'document' })
                : this.createToolContainer({ id: node.id, region: node.region ?? 'right', kind: 'tool' });
            group.id = node.id || group.id;
            group.region = node.region ?? (node.kind === 'document' ? 'center' : 'right');
            for (const descriptor of node.panels)
                group.addPanel(makePanel(descriptor));
            if (node.activePanelId && group.panels.some((panel) => panel.id === node.activePanelId)) {
                group.setActive(node.activePanelId);
            }
            else {
                group.activePanelId = group.panels[0]?.id ?? null;
            }
            return group;
        };
        const root = buildNode(data.root);
        const layout = new LayoutEngine({
            createToolContainer: this.createToolContainer,
            createDocumentContainer: this.createDocumentContainer,
        });
        layout.root = root;
        layout.resolveRegions(data.regions ?? {});
        // A layout without a document area cannot work; repair by creating a
        // document group and replacing the center branch.
        if (!layout.regions.center) {
            throw new LayoutSerializationError('Layout is missing the center document region.');
        }
        if (layout.regions.center.type === 'group' && layout.regions.center.kind !== 'document') {
            throw new LayoutSerializationError('The center region must contain a document group.');
        }
        const autoHide = (data.autoHide ?? []).map((entry) => ({
            panel: makePanel(entry.panel),
            side: entry.side,
        }));
        const floating = (data.floating ?? []).map((entry) => ({
            panel: makePanel(entry.panel),
            bounds: {
                x: finite(entry.bounds?.x, 80),
                y: finite(entry.bounds?.y, 80),
                width: Math.max(240, finite(entry.bounds?.width, 420)),
                height: Math.max(140, finite(entry.bounds?.height, 320)),
            },
            minimized: Boolean(entry.minimized),
            maximized: Boolean(entry.maximized),
        }));
        const closedPanels = (data.closedPanels ?? []).map((descriptor) => makePanel(descriptor));
        const allDocs = [...panelMap.values()].filter((panel) => panel.kind === 'document');
        let activeDocumentId = typeof data.activeDocumentId === 'string' ? data.activeDocumentId : null;
        if (!allDocs.some((panel) => panel.id === activeDocumentId)) {
            activeDocumentId = allDocs[0]?.id ?? null;
        }
        // Set state flags/final metadata.
        for (const panel of panelMap.values()) {
            panel.setState('docked');
            panel.pinned = true;
        }
        for (const entry of autoHide) {
            entry.panel.setState('autohide');
            entry.panel.pinned = false;
            entry.panel.lastRegion = entry.side;
        }
        for (const entry of floating) {
            entry.panel.setState('floating');
            entry.panel.pinned = false;
            entry.panel.floating = true;
        }
        for (const panel of closedPanels)
            panel.setState('closed');
        return { layout, panels: panelMap, activeDocumentId, autoHide, floating, closedPanels };
    }
}
function sanitizeSize(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 1;
}
function finite(value, fallback) {
    return Number.isFinite(Number(value)) ? Number(value) : fallback;
}
export class LayoutSerializationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'LayoutSerializationError';
    }
}
export { VERSION as LAYOUT_VERSION };
//# sourceMappingURL=LayoutSerializer.js.map
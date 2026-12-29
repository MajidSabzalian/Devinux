import { LayoutEngine } from './LayoutEngine.js';
import { DockContainer } from '../core/DockContainer.js';
import { DocumentContainer } from '../core/DocumentContainer.js';
import { DockPanel } from '../core/DockPanel.js';
declare const VERSION = 1;
/**
 * Converts the complete docking state to and from plain JSON.
 *
 * DOM nodes, functions and panel content never enter the serialized document.
 * Layouts reference panels by id; the panel factory reconnects live content.
 */
export declare class LayoutSerializer {
    #private;
    constructor({ createToolContainer, createDocumentContainer, createPanel, }?: {
        createDocumentContainer?: ((options: any) => DocumentContainer) | undefined;
        createPanel?: ((descriptor: any) => DockPanel) | undefined;
        createToolContainer?: ((options: any) => DockContainer) | undefined;
    });
    /**
     * @param {object} state
     * @param {import('./LayoutEngine.js').LayoutEngine} state.layout
     * @param {string|null} state.activeDocumentId
     * @param {{panel: import('../core/DockPanel.js').DockPanel, side: string}[]} state.autoHide
     * @param {{panel: import('../core/DockPanel.js').DockPanel, bounds: object, minimized?: boolean, maximized?: boolean}[]} state.floating
     * @param {import('../core/DockPanel.js').DockPanel[]} state.closedPanels
     */
    serialize({ layout, activeDocumentId, autoHide, floating, closedPanels }?: {
        activeDocumentId?: null | undefined;
        autoHide?: never[] | undefined;
        closedPanels?: never[] | undefined;
        floating?: never[] | undefined;
    }): {
        version: number;
        root: {
            type: string;
            id: any;
            direction: any;
            region: any;
            sizes: any[];
            children: any;
            kind?: undefined;
            activePanelId?: undefined;
            panels?: undefined;
        } | {
            direction?: undefined;
            sizes?: undefined;
            children?: undefined;
            type: string;
            id: any;
            kind: any;
            region: any;
            activePanelId: any;
            panels: any;
        };
        regions: any;
        activeDocumentId: null;
        autoHide: {
            side: any;
            panel: any;
        }[];
        floating: {
            panel: any;
            bounds: {
                x: any;
                y: any;
                width: any;
                height: any;
            };
            minimized: boolean;
            maximized: boolean;
        }[];
        closedPanels: any[];
    };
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
    deserialize(value: any): {
        layout: LayoutEngine;
        panels: Map<any, any>;
        activeDocumentId: any;
        autoHide: any;
        floating: any;
        closedPanels: any;
    };
}
export declare class LayoutSerializationError extends Error {
    constructor(message: any);
}
export { VERSION as LAYOUT_VERSION };

// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { PanelGroup } from '../layout/PanelGroup.js';
/**
 * A tabbed document group inside the center workspace.
 * Documents may be split into any number of nested document groups.
 */
export class DocumentContainer extends PanelGroup {
    constructor(options = {}) {
        super({ ...options, kind: 'document', region: 'center' });
    }
    get documents() {
        return this.panels;
    }
    get activeDocument() {
        return this.activePanel;
    }
    addDocument(document) {
        if (!document || document.kind !== 'document') {
            throw new TypeError('DocumentContainer only accepts document panels.');
        }
        return this.addPanel(document);
    }
    closeDocument(document) {
        return this.removePanel(document);
    }
}
//# sourceMappingURL=DocumentContainer.js.map
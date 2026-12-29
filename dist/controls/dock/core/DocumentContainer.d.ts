import { PanelGroup } from '../layout/PanelGroup.js';
/**
 * A tabbed document group inside the center workspace.
 * Documents may be split into any number of nested document groups.
 */
export declare class DocumentContainer extends PanelGroup {
    constructor(options?: {});
    get documents(): any;
    get activeDocument(): any;
    addDocument(document: any): any;
    closeDocument(document: any): any;
}

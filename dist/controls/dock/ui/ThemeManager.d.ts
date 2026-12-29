/**
 * Applies light/dark class names to the dock root and follows the OS theme
 * when requested. All colors live in CSS custom properties.
 */
export declare class ThemeManager {
    #private;
    constructor(theme?: string);
    set(theme: any): void;
    attach(root: any, onChange: any): void;
    get resolved(): any;
    destroy(): void;
}

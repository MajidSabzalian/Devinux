// Devinux UI Toolkit - Component documentation live previews
// Mounts a real component example inside every [data-live-preview] stage.
import { d } from './base/devinux.js';
import { devinuxButton } from './controls/devinuxButton.js';
import { devinuxTextBox } from './controls/devinuxTextBox.js';
import { devinuxCheckBox } from './controls/devinuxCheckBox.js';
import { devinuxRadioBox } from './controls/devinuxRadioBox.js';
import { devinuxCheckBoxList } from './controls/devinuxCheckBoxList.js';
import { devinuxRadioBoxList } from './controls/devinuxRadioBoxList.js';
import { devinuxListBox } from './controls/devinuxListBox.js';
import { devinuxComboBox } from './controls/devinuxComboBox.js';
import { devinuxPage } from './controls/devinuxPage.js';
import { devinuxTabControl } from './controls/devinuxTabControl.js';
import { devinuxSlider } from './controls/devinuxSlider.js';
import { devinuxGridView } from './controls/devinuxGridView.js';
import { devinuxMenuBar } from './controls/devinuxMenuBar.js';
import { devinuxNotifyCenter } from './controls/devinuxNotifyCenter.js';
import { devinuxTreeView } from './controls/devinuxTreeView.js';
import { devinuxDockManager } from './controls/devinuxDockManager.js';
import { devinuxDatePicker } from './controls/devinuxDatePicker.js';
import { devinuxContextMenu } from './controls/devinuxContextMenu.js';
import { devinuxFileBrowser } from './controls/devinuxFileBrowser.js';
import { devinuxPanel } from './controls/devinuxPanel.js';
import { devinuxColorChooser } from './controls/devinuxColorChooser.js';
import { devinuxPropertyInfo } from './controls/devinuxPropertyInfo.js';
const sliderImage = (color, label) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='800' height='360'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stop-color='${color}'/>
          <stop offset='1' stop-color='#111827'/>
        </linearGradient>
      </defs>
      <rect width='800' height='360' fill='url(#g)'/>
      <text x='400' y='192' font-family='sans-serif' font-size='44' fill='white' text-anchor='middle'>${label}</text>
    </svg>`)}`;
const docsGridAvatar = (initials, color) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><circle cx='20' cy='20' r='20' fill='${color}'/><text x='20' y='25' font-family='sans-serif' font-size='13' fill='white' text-anchor='middle'>${initials}</text></svg>`)}`;
const docsGridImage = (color, label) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72'><rect width='72' height='72' rx='14' fill='${color}'/><circle cx='36' cy='27' r='12' fill='white' opacity='.85'/><path d='M18 58c4-13 11-19 18-19s14 6 18 19' fill='white' opacity='.55'/><text x='36' y='68' font-family='sans-serif' font-size='8' fill='white' text-anchor='middle'>${label}</text></svg>`)}`;
const docsGridRows = [
    { id: 1, image: docsGridImage('#6366f1', 'PRO'), avatar: docsGridAvatar('SA', '#6366f1'), name: 'Pro Dashboard Kit', category: 'UI Kit', price: 129, discount: 24, rating: 4.8, progress: 92, sales: 1842, stock: true, status: 'active', updated: '2026-12-18', owner: 'Sara Ahmadi' },
    { id: 2, image: docsGridImage('#0ea5e9', 'GRID'), avatar: docsGridAvatar('MR', '#0ea5e9'), name: 'GridView Enterprise', category: 'Data', price: 249, discount: 18, rating: 4.6, progress: 78, sales: 1260, stock: true, status: 'active', updated: '2026-12-16', owner: 'Mohammad Rezaei' },
    { id: 3, image: docsGridImage('#10b981', 'RTL'), avatar: docsGridAvatar('NK', '#10b981'), name: 'Persian RTL Pack', category: 'Localization', price: 89, discount: 35, rating: 4.9, progress: 64, sales: 978, stock: true, status: 'pending', updated: '2026-12-14', owner: 'Niloofar Karimi' },
    { id: 4, image: docsGridImage('#f59e0b', 'DATE'), avatar: docsGridAvatar('AH', '#f59e0b'), name: 'Jalali DatePicker', category: 'Input', price: 59, discount: 12, rating: 4.4, progress: 48, sales: 744, stock: false, status: 'active', updated: '2026-12-11', owner: 'Amir Hosseini' },
    { id: 5, image: docsGridImage('#ef4444', 'DOCK'), avatar: docsGridAvatar('ZM', '#ef4444'), name: 'DockManager Pro', category: 'Layout', price: 319, discount: 8, rating: 4.7, progress: 86, sales: 531, stock: true, status: 'active', updated: '2026-12-09', owner: 'Zahra Moradi' },
    { id: 6, image: docsGridImage('#8b5cf6', 'THEME'), avatar: docsGridAvatar('RK', '#8b5cf6'), name: 'Midnight Theme', category: 'Theme', price: 39, discount: 42, rating: 4.2, progress: 31, sales: 412, stock: false, status: 'inactive', updated: '2026-12-04', owner: 'Reza Khosravi' }
];
const previewCities = [
    'Tehran', 'Shiraz', 'Isfahan', 'Mashhad', 'Tabriz', 'Karaj', 'Qom', 'Ahvaz',
    'Kermanshah', 'Urmia', 'Rasht', 'Zahedan', 'Hamadan', 'Kerman', 'Yazd', 'Ardabil'
];
const fetchCities = async ({ query, page, pageSize, signal }) => {
    await new Promise(resolve => setTimeout(resolve, 350));
    if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }
    const filtered = previewCities.filter(city => city.toLowerCase().includes(query.toLowerCase()));
    const start = (page - 1) * pageSize;
    return {
        items: filtered.slice(start, start + pageSize).map(city => ({ label: city, value: city.toLowerCase() })),
        total: filtered.length
    };
};
const previews = {
    propertyinfo: () => [
        new devinuxPropertyInfo({
            title: 'Application settings',
            style: { width: '100%' },
            object: {
                appName: 'Devinux Dashboard',
                port: 5500,
                debug: false,
                theme: 'dark',
                accentColor: '#0d6efd',
                layout: { rtl: true, density: 'compact' },
                notifications: { enabled: true, position: 'top-right' }
            },
            enums: {
                theme: ['light', 'dark', 'system'],
                'layout.density': ['compact', 'comfortable'],
                'notifications.position': ['top-left', 'top-right', 'bottom-left', 'bottom-right']
            },
            onChange: (path, value) => console.log(path, value)
        }).render()
    ],
    colorchooser: () => [
        new devinuxColorChooser({ display: 'simple', value: '#0d6efd' }).render(),
        new devinuxColorChooser({ display: 'full', value: 'rgba(220, 53, 69, .72)', style: { width: '16rem' } }).render(),
        new devinuxColorChooser({ display: 'simple', nativePicker: false, value: '#198754' }).render(),
        new devinuxColorChooser({ display: 'full', nativePicker: false, value: 'rgba(13, 202, 240, .65)', rtl: true, style: { width: '16rem' } }).render()
    ],
    button: () => [
        devinuxButton.primary({ label: 'Primary' }).render(),
        devinuxButton.outline({ label: 'Outline' }).render(),
        devinuxButton.ghost({ label: 'Ghost' }).render(),
        devinuxButton.danger({ label: 'Danger' }).render(),
        devinuxButton.primary({ label: 'Saving', loading: true }).render()
    ],
    textbox: () => [
        devinuxTextBox.text({ placeholder: 'Text input' }).render(),
        devinuxTextBox.email({ placeholder: 'you@example.com' }).render(),
        devinuxTextBox.password({ placeholder: 'Password' }).render(),
        devinuxTextBox.text({ placeholder: 'Disabled', disabled: true }).render()
    ],
    checkbox: () => [
        new devinuxCheckBox({ label: 'Checked', checked: true }).render(),
        new devinuxCheckBox({ label: 'Indeterminate', indeterminate: true }).render(),
        new devinuxCheckBox({ label: 'Disabled', disabled: true }).render()
    ],
    radiobox: () => [
        new devinuxRadioBox({ label: 'Option A', name: 'doc-radio', value: 'a', checked: true }).render(),
        new devinuxRadioBox({ label: 'Option B', name: 'doc-radio', value: 'b' }).render()
    ],
    checkboxlist: () => [
        new devinuxCheckBoxList({
            items: [
                { label: 'Item one', value: 'a' },
                { label: 'Item two', value: 'b' },
                { label: 'Item three (disabled)', value: 'c', disabled: true }
            ],
            selectedValues: ['a']
        }).render()
    ],
    radioboxlist: () => [
        new devinuxRadioBoxList({
            items: [
                { label: 'Option A', value: 'a' },
                { label: 'Option B', value: 'b' }
            ],
            selectedValue: 'a',
            name: 'doc-radios'
        }).render()
    ],
    combobox: () => [
        new devinuxComboBox({
            placeholder: 'Select a country',
            items: [
                { label: 'Iran', value: 'ir' },
                { label: 'Germany', value: 'de' },
                { label: 'Japan', value: 'jp' }
            ],
            selectedValue: 'de'
        }).render()
    ],
    'combobox-remote': () => [
        new devinuxComboBox({
            fetcher: fetchCities,
            pageSize: 5,
            placeholder: 'Search cities (AJAX)'
        }).render(),
        new devinuxComboBox({
            fetcher: fetchCities,
            pageSize: 5,
            infiniteScroll: false,
            placeholder: 'Load more pages'
        }).render()
    ],
    page: () => {
        const inline = new devinuxPage({
            width: 360,
            height: 130,
            content: '<p style="margin: 0;">Rendered inline with <code>portalTo()</code>: content only.</p>'
        });
        const modal = new devinuxPage({
            title: 'Edit profile',
            icon: 'user',
            width: 420,
            content: '<p style="margin: 0;">Opened with <code>modalTo()</code>. Try the window controls, dragging the header or pressing Escape.</p>',
            buttons: [
                { label: 'Cancel', variant: 'ghost', onClick: () => modal.close() },
                { label: 'Save', icon: 'check', onClick: () => modal.close() }
            ]
        });
        return [
            inline.render(),
            new devinuxButton({
                label: 'Open modal',
                icon: 'up-right-and-down-left-from-center',
                onClick: () => modal.modalTo()
            }).render()
        ];
    },
    contextmenu: () => {
        const target = document.createElement('div');
        target.textContent = 'Right-click for the Devinux ContextMenu';
        target.style.cssText = 'display:flex;align-items:center;justify-content:center;min-height:120px;border:1px dashed var(--color-border);border-radius:8px;width:100%;';
        new devinuxContextMenu({
            target,
            items: [
                { title: 'Open', icon: 'folder-open', shortcut: 'Enter' },
                { title: 'Copy', icon: 'copy', shortcut: 'Ctrl+C' },
                { line: true },
                { title: 'Share', icon: 'share-nodes', items: [{ title: 'Copy link' }, { title: 'Email' }] },
                { title: 'Delete', icon: 'trash', disabled: true }
            ]
        }).render();
        return [new d(target)];
    },
    tabcontrol: () => [
        new devinuxTabControl({
            items: [
                { id: 'overview', label: 'Overview', icon: 'circle-info', content: '<p style="margin: 0;">Overview content rendered through a <code>devinuxPage</code>.</p>' },
                { id: 'settings', label: 'Settings', icon: 'gear', content: '<p style="margin: 0;">Settings content rendered through a <code>devinuxPage</code>.</p>' },
                { id: 'disabled', label: 'Disabled', content: '', disabled: true }
            ]
        }).render()
    ],
    slider: () => [
        new devinuxSlider({
            height: 190,
            interval: 3500,
            items: [
                { image: sliderImage('#2563eb', 'Slide 1'), alt: 'Blue slide', title: 'First slide', caption: 'Image or content items' },
                { image: sliderImage('#db2777', 'Slide 2'), alt: 'Pink slide', title: 'Second slide', caption: 'Bullets, arrows and progress' },
                { image: sliderImage('#059669', 'Slide 3'), alt: 'Green slide', title: 'Third slide', caption: 'Hover to pause' }
            ]
        }).render()
    ],
    listbox: () => [
        new devinuxListBox({
            mode: 'multi',
            isFilterable: true,
            filterPlaceholder: 'Filter channels...',
            pageSize: 4,
            selectedValues: ['email', 'sms'],
            items: [
                { label: 'Email', value: 'email', icon: 'fa-envelope' },
                { label: 'SMS', value: 'sms', icon: 'fa-comment-sms' },
                { label: 'Push', value: 'push', icon: 'fa-bell' },
                { label: 'Webhook', value: 'webhook', icon: 'fa-link' },
                { label: 'Slack', value: 'slack', icon: 'fa-slack' },
                { label: 'Teams', value: 'teams', icon: 'fa-users', disabled: true }
            ]
        }).render()
    ],
    datepicker: () => {
        const start = new Date();
        start.setDate(start.getDate() - 3);
        const end = new Date();
        end.setDate(end.getDate() + 3);
        return [
            devinuxDatePicker.persian({ value: new Date(), showToday: true }).render(),
            devinuxDatePicker.gregorian({ value: new Date(), showToday: true }).render(),
            devinuxDatePicker.persian({ value: new Date(), showTime: true, showToday: true }).render(),
            new devinuxDatePicker({ range: true, value: { start, end }, showToday: true }).render()
        ];
    },
    dockmanager: () => {
        const dock = new devinuxDockManager({
            height: '24rem',
            panels: [
                {
                    id: 'explorer',
                    page: new devinuxPage({ title: 'Explorer', icon: 'folder', content: 'Solution Explorer - files and symbols.' }),
                    position: 'left'
                },
                {
                    id: 'properties',
                    page: new devinuxPage({ title: 'Properties', icon: 'sliders', content: 'Properties of the active selection.' }),
                    position: 'right'
                },
                {
                    id: 'readme',
                    page: new devinuxPage({ title: 'README.md', icon: 'file-code', content: 'Dock with a tabbed document workspace and tool windows.' }),
                    kind: 'document'
                }
            ]
        });
        return [dock.render()];
    },
    filebrowser: () => {
        const root = new Date().getTime().toString(36);
        const files = [
            {
                id: 'docs',
                name: 'Documents',
                folder: true,
                parentId: null,
                hasChildren: true,
                children: [
                    { id: 'docs-spec', name: 'spec.docx', folder: false, parentId: 'docs', size: 28400, modified: Date.now() },
                    { id: 'docs-budget', name: 'budget.xlsx', folder: false, parentId: 'docs', size: 12300, modified: Date.now() }
                ]
            },
            {
                id: 'pics',
                name: 'Pictures',
                folder: true,
                parentId: null,
                hasChildren: true,
                children: [
                    { id: 'pics-team', name: 'team.jpg', folder: false, parentId: 'pics', size: 820000, modified: Date.now() },
                    { id: 'pics-logo', name: 'logo.png', folder: false, parentId: 'pics', size: 41000, modified: Date.now() }
                ]
            },
            { id: 'report', name: 'report.pdf', folder: false, parentId: null, size: 84213, modified: Date.now() },
            { id: 'index', name: 'index.html', folder: false, parentId: null, size: 4096, modified: Date.now() },
            { id: 'photo', name: 'photo.jpg', folder: false, parentId: null, size: 2048000, modified: Date.now() }
        ];
        return [
            new devinuxFileBrowser({
                height: '22rem',
                items: files,
                fileTypes: [
                    { extensions: ['jpg', 'png'], icon: 'file-image', color: '#0ca678', label: 'Image' },
                    { extensions: ['pdf'], icon: 'file-pdf', color: '#d9480f', label: 'PDF' }
                ],
                allowDropUpload: true,
                onOpen: entry => console.log('opened', entry.name)
            }).render()
        ];
    },
    treeview: () => [
        new devinuxTreeView({
            showCheckboxes: true,
            cascadeCheck: true,
            selectedId: 'controls',
            checkedIds: ['treeview'],
            expandedIds: ['src', 'controls'],
            items: [
                {
                    id: 'src',
                    text: 'src',
                    icon: 'folder',
                    expanded: true,
                    children: [
                        {
                            id: 'controls',
                            text: 'controls',
                            icon: 'folder',
                            expanded: true,
                            children: [
                                { id: 'button', text: 'devinuxButton.ts', icon: 'file-code' },
                                { id: 'treeview', text: 'devinuxTreeView.ts', icon: 'file-code' }
                            ]
                        },
                        {
                            id: 'styles',
                            text: 'styles',
                            icon: 'folder',
                            children: [
                                { id: 'default-scss', text: 'default.scss', icon: 'file-code' }
                            ]
                        }
                    ]
                },
                { id: 'package', text: 'package.json', icon: 'file-code' },
                { id: 'readme', text: 'README.md', icon: 'file-lines' }
            ]
        }).render()
    ],
    gridview: () => [
        new devinuxGridView({
            columns: [
                { key: 'image', header: 'Preview', type: 'image', width: 78, align: 'center', sortable: false, filterable: false },
                { key: 'avatar', header: 'Owner', type: 'avatar', width: 56, align: 'center', sortable: false, filterable: false },
                { key: 'name', header: 'Product', group: 'Catalog', fill: true, sortable: true, filterable: true },
                { key: 'category', header: 'Category', group: 'Catalog', type: 'badge', width: 125, sortable: true, filterable: true, badges: { 'UI Kit': 'info', Data: 'success', Localization: 'warning', Input: 'primary', Layout: 'secondary', Theme: 'muted' } },
                { key: 'price', header: 'Price', group: 'Commerce', type: 'number', align: 'right', width: 95, sortable: true, formatter: value => `$${Number(value).toFixed(2)}`, footer: rows => `Avg $${Math.round(rows.reduce((sum, row) => sum + row.price, 0) / Math.max(rows.length, 1))}` },
                { key: 'discount', header: 'Off', group: 'Commerce', type: 'progress', max: 50, width: 105, align: 'center', sortable: true },
                { key: 'rating', header: 'Rating', group: 'Quality', type: 'rating', max: 5, width: 120, align: 'center', sortable: true },
                { key: 'progress', header: 'Adoption', group: 'Quality', type: 'progress', width: 125, align: 'center', sortable: true },
                { key: 'sales', header: 'Sales', group: 'Commerce', type: 'number', width: 85, align: 'right', sortable: true, formatter: value => Number(value).toLocaleString('en-US') },
                { key: 'stock', header: 'Stock', group: 'Commerce', type: 'boolean', width: 68, align: 'center' },
                { key: 'status', header: 'Status', group: 'Commerce', type: 'badge', width: 105, align: 'center', badges: { active: 'success', pending: 'warning', inactive: 'muted' } },
                { key: 'updated', header: 'Updated', group: 'Catalog', type: 'date', width: 115, align: 'center', sortable: true },
                { key: 'owner', header: 'Owner name', group: 'Catalog', type: 'link', width: 145, href: row => `mailto:${String(row.owner).toLowerCase().replace(/ /g, '.')}@devinux.io` }
            ],
            rows: docsGridRows,
            rowKey: 'id',
            pageSize: 4,
            pageSizeOptions: [4, 6, 10],
            showCheckbox: true,
            showRowNumbers: true,
            isMultiSelect: true,
            isColumnGrouping: true,
            isFooter: true,
            isColumnReordering: true,
            isPaginational: true,
            isSortable: true,
            isFilterable: true,
            onRowClick: row => console.log('Docs GridView row:', row.name),
            onRowSelect: (row, selected) => console.log('Docs GridView selection:', row.name, selected)
        }).render()
    ],
    menubar: () => [
        new devinuxMenuBar({
            items: [
                {
                    title: 'File',
                    icon: 'fa-file',
                    items: [
                        { title: 'New', icon: 'fa-file-circle-plus', description: 'Create a document', shortcut: 'Ctrl+N' },
                        { title: 'Open', icon: 'fa-folder-open', shortcut: 'Ctrl+O' },
                        { line: true },
                        { title: 'Exit', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4', disabled: true }
                    ]
                },
                {
                    title: 'View',
                    icon: 'fa-eye',
                    items: [
                        { title: 'Word wrap', checkable: true, checked: true },
                        { title: 'Zoom', icon: 'fa-magnifying-glass', items: [{ title: 'Zoom in' }, { title: 'Zoom out' }] }
                    ]
                },
                { title: 'Help', icon: 'fa-circle-question', items: [{ title: 'About' }] }
            ]
        }).render(),
        new devinuxMenuBar({
            rtl: true,
            ariaLabel: 'نوار منو',
            items: [
                {
                    title: 'پرونده',
                    icon: 'fa-file',
                    items: [
                        { title: 'جدید', shortcut: 'Ctrl+N' },
                        { title: 'باز کردن', shortcut: 'Ctrl+O' }
                    ]
                },
                { title: 'راهنما', icon: 'fa-circle-question', items: [{ title: 'درباره' }] }
            ]
        }).render()
    ],
    notifycenter: () => {
        const center = new devinuxNotifyCenter({
            vertical: 'near',
            horizontal: 'far',
            timeout: 5000,
            interval: 50,
            progress: true,
            isClosable: true,
            maxVisible: 4
        });
        const trigger = (label, variant, icon, onClick) => new devinuxButton({ label, variant, size: 'sm', icon, onClick }).render();
        return [
            trigger('Success', 'primary', 'circle-check', () => center.success('Changes saved successfully.', { title: 'Saved' })),
            trigger('Info', 'outline', 'circle-info', () => center.info('A new toolkit version is available.', { title: 'Update' })),
            trigger('Warning', 'outline', 'triangle-exclamation', () => center.warning('Your session expires in 5 minutes.', { title: 'Session' })),
            trigger('Error', 'danger', 'circle-xmark', () => center.error('Could not upload the file.', { title: 'Upload failed', timeout: 0 })),
            trigger('Alert (user)', 'ghost', 'bullhorn', () => center.user('Maintenance starts at 22:00.', { type: 'alert', title: 'Maintenance', timeout: 6000, icon: 'bullhorn', color: '#f97316' })),
            trigger('System', 'ghost', 'gear', () => center.system('Background sync finished.')),
            trigger('Clear', 'outline', 'trash', () => center.closeAll()),
            center.render()
        ];
    },
    panel: () => {
        const rows = Array.from({ length: 18 }, (_, index) => `<p style="margin: 0 0 0.55rem;">Panel row ${index + 1} — the custom scrollbar fades out when scrolling stops.</p>`).join('');
        const tiles = Array.from({ length: 14 }, (_, index) => {
            const hue = (index * 31) % 360;
            return `<div style="flex: 0 0 120px; height: 84px; border-radius: 10px; display: grid; place-items: center; font-weight: 600; color: #fff; background: hsl(${hue} 66% 52%);">Card ${index + 1}</div>`;
        }).join('');
        return [
            new devinuxPanel({
                height: '11rem',
                isVertical: true,
                isHorizontal: false,
                appearance: 'inline',
                autoHide: true,
                content: `<div style="padding: 0.85rem 1rem;">${rows}</div>`
            }).render(),
            new devinuxPanel({
                isVertical: false,
                isHorizontal: true,
                appearance: 'outline',
                autoHide: false,
                gap: 4,
                content: `<div style="display: flex; gap: 0.65rem; padding: 0.85rem; width: max-content;">${tiles}</div>`
            }).render()
        ];
    }
};
function mountPreview(stage) {
    if (stage.dataset.mounted === 'true')
        return;
    const key = stage.dataset.livePreview;
    if (!key)
        return;
    const factory = previews[key];
    if (!factory)
        return;
    const previewContent = document.createElement('div');
    previewContent.className = 'doc-modal-preview-content';
    factory().forEach(item => {
        const node = item.get(0);
        if (!node)
            return;
        const fields = [];
        if (node.matches('input:not([type="checkbox"]):not([type="radio"]), select')) {
            fields.push(node);
        }
        node
            .querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), select')
            .forEach(field => fields.push(field));
        fields.forEach(field => {
            if (!field.hasAttribute('aria-label')) {
                field.setAttribute('aria-label', `Devinux ${key} preview`);
            }
        });
        previewContent.appendChild(node);
    });
    stage.appendChild(previewContent);
    stage.dataset.mounted = 'true';
}
function mountPreviews(root = document) {
    root.querySelectorAll('[data-live-preview]').forEach(mountPreview);
}
const CODE_KEYWORDS = new Set([
    'import', 'from', 'export', 'default', 'const', 'let', 'var', 'new', 'async', 'await',
    'return', 'if', 'else', 'for', 'of', 'in', 'while', 'do', 'switch', 'case', 'break',
    'continue', 'function', 'class', 'extends', 'implements', 'interface', 'type', 'enum',
    'public', 'private', 'protected', 'readonly', 'static', 'this', 'super', 'void', 'as',
    'typeof', 'instanceof', 'try', 'catch', 'finally', 'throw', 'true', 'false', 'null',
    'undefined', 'delete', 'yield', 'keyof', 'declare', 'namespace', 'abstract'
]);
function escapeCodeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
function formatCode(source) {
    return source
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+$/gm, '')
        .replace(/^\n+|\n+$/g, '');
}
function highlightCode(source) {
    const tokens = [];
    const push = (cls, value) => {
        const escaped = escapeCodeHtml(value);
        tokens.push(cls ? '<span class="tok-' + cls + '">' + escaped + '</span>' : escaped);
    };
    let i = 0;
    while (i < source.length) {
        const rest = source.slice(i);
        const ws = /^\s+/.exec(rest);
        if (ws) {
            push('', ws[0]);
            i += ws[0].length;
            continue;
        }
        if (rest.startsWith('//')) {
            const comment = /^\/\/[^\n]*/.exec(rest)[0];
            push('comment', comment);
            i += comment.length;
            continue;
        }
        if (rest.startsWith('/*')) {
            const end = source.indexOf('*/', i + 2);
            const comment = end >= 0 ? source.slice(i, end + 2) : source.slice(i);
            push('comment', comment);
            i += comment.length;
            continue;
        }
        const ch = source[i];
        if (ch === "'" || ch === '"' || ch === '`') {
            let j = i + 1;
            while (j < source.length) {
                if (source[j] === '\\') {
                    j += 2;
                    continue;
                }
                if (source[j] === ch) {
                    j += 1;
                    break;
                }
                j += 1;
            }
            push('string', source.slice(i, j));
            i = j;
            continue;
        }
        const num = /^(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)/.exec(rest);
        if (num && !/[A-Za-z0-9_$]/.test(source[i - 1] || '')) {
            push('number', num[0]);
            i += num[0].length;
            continue;
        }
        const id = /^[A-Za-z_$][\w$]*/.exec(rest);
        if (id) {
            const word = id[0];
            const after = source.slice(i + word.length);
            let cls = '';
            if (CODE_KEYWORDS.has(word))
                cls = 'keyword';
            else if (/^\s*\(/.test(after))
                cls = 'function';
            else if (/^[A-Z]/.test(word))
                cls = 'type';
            push(cls, word);
            i += word.length;
            continue;
        }
        if (/[{}()\[\]]/.test(ch)) {
            push('punct', ch);
            i += 1;
            continue;
        }
        if (/[=+\-*/%<>!&|?:;,.~^@]/.test(ch)) {
            push('operator', ch);
            i += 1;
            continue;
        }
        push('', ch);
        i += 1;
    }
    return tokens.join('');
}
function decorateCodeBlocks(root) {
    root.querySelectorAll('pre.doc-code').forEach(pre => {
        if (pre.dataset.formatted === 'true')
            return;
        const code = pre.querySelector('code') ?? pre;
        const source = formatCode(code.textContent ?? '');
        code.innerHTML = highlightCode(source);
        pre.dataset.formatted = 'true';
        if (pre.parentElement?.classList.contains('doc-code-block'))
            return;
        const wrapper = document.createElement('div');
        wrapper.className = 'doc-code-block';
        const head = document.createElement('div');
        head.className = 'doc-code-head';
        const lang = document.createElement('span');
        lang.className = 'doc-code-lang';
        lang.textContent = 'TypeScript';
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'doc-code-copy';
        copy.title = 'Copy code';
        const icon = document.createElement('i');
        icon.className = 'fa fa-copy';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = 'Copy';
        copy.append(icon, label);
        head.append(lang, copy);
        const parent = pre.parentNode;
        if (parent) {
            parent.insertBefore(wrapper, pre);
            wrapper.append(head, pre);
        }
    });
}
async function copyCodeText(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
    }
    catch {
        // Fall back to execCommand below.
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
        document.execCommand('copy');
    }
    finally {
        area.remove();
    }
}
document.addEventListener('click', event => {
    const button = event.target?.closest('.doc-code-copy');
    if (!button)
        return;
    const block = button.closest('.doc-code-block');
    const code = block?.querySelector('pre.doc-code code');
    if (!code)
        return;
    void copyCodeText(code.textContent ?? '').then(() => {
        const label = button.querySelector('span');
        if (label)
            label.textContent = 'Copied';
        window.setTimeout(() => {
            if (label)
                label.textContent = 'Copy';
        }, 1400);
    });
});
function initDocTabs(root = document) {
    root.querySelectorAll('[data-doc-tabs]').forEach(container => {
        const templates = Array.from(container.querySelectorAll('template[data-doc-tab]'));
        if (templates.length === 0)
            return;
        templates.forEach(template => decorateCodeBlocks(template.content));
        const tabs = new devinuxTabControl({
            ariaLabel: 'Documentation sections',
            items: templates.map(template => ({
                label: template.dataset.docTab || '',
                icon: template.dataset.docIcon || '',
                content: template.innerHTML
            })),
            onChange: () => {
                const root = tabs.getElement();
                if (root)
                    mountPreviews(root);
            }
        });
        const node = tabs.render().get(0);
        if (node)
            container.replaceWith(node);
    });
}
function initDocsGallery() {
    const grid = document.getElementById('docCardGrid');
    const search = document.getElementById('docSearch');
    const source = document.getElementById('docSourceSections');
    if (!grid || !source)
        return;
    const sections = Array.from(source.querySelectorAll(':scope > .doc-comp'));
    const cards = sections.map(section => {
        const title = section.querySelector('.doc-comp-title h2');
        const description = section.querySelector('.doc-comp-title p');
        const icon = section.querySelector('.doc-comp-icon i');
        const id = section.id;
        const name = title?.textContent?.replace(/\s+/g, ' ').trim() || id;
        const summary = description?.textContent?.replace(/\s+/g, ' ').trim() || '';
        const iconClass = icon?.className || 'fa fa-book';
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'doc-reference-card';
        card.dataset.search = `${name} ${summary} ${id}`.toLowerCase();
        card.setAttribute('aria-label', `Open ${name} documentation`);
        card.innerHTML = `
      <span class="doc-reference-card__icon"><i class="${iconClass}" aria-hidden="true"></i></span>
      <span class="doc-reference-card__body">
        <span class="doc-reference-card__meta"><span>Reference</span><span class="pill">${id}</span></span>
        <strong class="doc-reference-card__name"></strong>
        <span class="doc-reference-card__description"></span>
      </span>
      <i class="fa fa-arrow-up-right-from-square doc-reference-card__arrow" aria-hidden="true"></i>`;
        card.querySelector('.doc-reference-card__name').textContent = name;
        card.querySelector('.doc-reference-card__description').textContent = summary;
        card.addEventListener('click', () => openDocumentation(section));
        grid.appendChild(card);
        return card;
    });
    const filter = () => {
        const term = search?.value.trim().toLowerCase() || '';
        let visible = 0;
        cards.forEach(card => {
            const matches = !term || (card.dataset.search || '').includes(term);
            card.hidden = !matches;
            if (matches)
                visible += 1;
        });
        let empty = grid.querySelector('.doc-card-empty');
        if (visible === 0) {
            if (!empty) {
                empty = document.createElement('p');
                empty.className = 'doc-card-empty';
                empty.textContent = 'No documentation matches your search.';
                grid.appendChild(empty);
            }
        }
        else {
            empty?.remove();
        }
    };
    search?.addEventListener('input', filter);
}
function openDocumentation(section) {
    const content = document.createElement('div');
    content.className = 'doc-modal-content';
    const tabs = section.querySelector('[data-doc-tabs]');
    const sourceContent = tabs || section.querySelector('.doc-comp-body');
    if (sourceContent) {
        content.appendChild(sourceContent.cloneNode(true));
    }
    const title = section.querySelector('.doc-comp-title h2')?.textContent?.replace(/\s+/g, ' ').trim() || 'Documentation';
    const icon = section.querySelector('.doc-comp-icon i')?.className || 'fa fa-book';
    const page = new devinuxPage({
        title,
        icon: icon.replace(/^fa\s+fa-/, ''),
        content,
        width: 'min(1120px, 95vw)',
        height: 'auto',
        maxHeight: '92vh',
        footer: false,
        closeOnBackdrop: true,
        closeOnEscape: true,
        ariaLabel: `${title} documentation`
    });
    page.modalTo();
    initDocTabs(content);
    mountPreviews(content);
    content.querySelectorAll('pre.doc-code').forEach(pre => decorateCodeBlocks(pre));
}
initDocsGallery();
//# sourceMappingURL=docs.js.map
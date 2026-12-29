// Devinux UI Toolkit - Component Explorer
// Renders exactly one component demo at a time, selected from the sidebar.
import { _d, d } from './base/devinux.js';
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
// Helpers
function create(tag, className, text) {
    const element = document.createElement(tag);
    if (className)
        element.className = className;
    if (text !== undefined)
        element.textContent = text;
    return element;
}
function stack(stage, rendered, direction = 'column') {
    const wrapper = create('div', direction === 'row' ? 'demo-row' : 'demo-stack');
    rendered.forEach(item => {
        const node = item.get(0);
        if (node)
            wrapper.appendChild(node);
    });
    stage.appendChild(wrapper);
    return wrapper;
}
function liveOutput(wrapper, initial) {
    const output = create('code', 'demo-output', initial);
    wrapper.appendChild(output);
    return (text) => {
        output.textContent = text;
    };
}
// Notifications mounted on <body> must be destroyed when the preview rerenders.
const demoCleanups = [];
function registerCleanup(cleanup) {
    demoCleanups.push(cleanup);
}
// Button
const buttonVariant = (variant, label) => ({
    label,
    mount: stage => {
        stack(stage, [new devinuxButton({ label, variant }).render()]);
    }
});
const buttonSize = (size) => ({
    label: size,
    mount: stage => {
        stack(stage, [new devinuxButton({ label: size.toUpperCase(), size }).render()]);
    }
});
const buttonDemo = {
    id: 'button',
    name: 'Button',
    category: 'Actions',
    icon: 'fa-hand-pointer',
    description: 'Variants, sizes, icons, loading state, RTL and link rendering for every action in the UI.',
    code: [
        "import { devinuxButton } from './controls/devinuxButton.js';",
        '',
        'const button = devinuxButton.primary({',
        "  label: 'Save changes',",
        "  icon: 'check'",
        '});',
        '',
        'document.body.appendChild(button.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Variants',
            examples: [
                buttonVariant('primary', 'Primary'),
                buttonVariant('secondary', 'Secondary'),
                buttonVariant('success', 'Success'),
                buttonVariant('danger', 'Danger'),
                buttonVariant('warning', 'Warning'),
                buttonVariant('info', 'Info'),
                buttonVariant('outline', 'Outline'),
                buttonVariant('ghost', 'Ghost'),
                buttonVariant('link', 'Link')
            ]
        },
        {
            title: 'Sizes',
            examples: [buttonSize('xs'), buttonSize('sm'), buttonSize('md'), buttonSize('lg'), buttonSize('xl')]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'default',
                    mount: stage => {
                        stack(stage, [new devinuxButton({ label: 'Click me' }).render()]);
                    }
                },
                {
                    label: 'loading',
                    mount: stage => {
                        stack(stage, [new devinuxButton({ label: 'Saving', loading: true }).render()]);
                    }
                },
                {
                    label: 'disabled',
                    mount: stage => {
                        stack(stage, [new devinuxButton({ label: 'Disabled', disabled: true }).render()]);
                    }
                },
                {
                    label: 'full width',
                    mount: stage => {
                        stack(stage, [new devinuxButton({ label: 'Full width', fullWidth: true }).render()]);
                    }
                }
            ]
        },
        {
            title: 'Icons & RTL',
            examples: [
                {
                    label: 'icon start',
                    mount: stage => {
                        stack(stage, [new devinuxButton({ label: 'Download', icon: 'download' }).render()]);
                    }
                },
                {
                    label: 'icon end',
                    mount: stage => {
                        stack(stage, [
                            new devinuxButton({ label: 'Continue', icon: 'arrow-right', iconPosition: 'end' }).render()
                        ]);
                    }
                },
                {
                    label: 'rtl',
                    mount: stage => {
                        stack(stage, [
                            new devinuxButton({
                                label: 'ذخیره تغییرات',
                                icon: 'check',
                                iconPosition: 'end',
                                rtl: true
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// TextBox
const textboxType = (type, placeholder, value = '') => ({
    label: type,
    mount: stage => {
        stack(stage, [new devinuxTextBox({ type, placeholder, value }).render()]);
    }
});
const textboxDemo = {
    id: 'textbox',
    name: 'TextBox',
    category: 'Text Input',
    icon: 'fa-keyboard',
    description: 'Single-line input supporting text, email, password, number, tel, url and search types.',
    code: [
        "import { devinuxTextBox } from './controls/devinuxTextBox.js';",
        '',
        'const email = new devinuxTextBox({',
        "  type: 'email',",
        "  placeholder: 'you@example.com',",
        "  required: true",
        '});',
        '',
        'document.body.appendChild(email.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Types',
            examples: [
                textboxType('text', 'Type something…'),
                textboxType('email', 'you@example.com'),
                textboxType('password', '••••••••'),
                textboxType('number', 'Amount', '42'),
                textboxType('tel', '+1 555 0100'),
                textboxType('url', 'https://example.com'),
                textboxType('search', 'Search…')
            ]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'filled',
                    mount: stage => {
                        stack(stage, [new devinuxTextBox({ value: 'Filled value' }).render()]);
                    }
                },
                {
                    label: 'disabled',
                    mount: stage => {
                        stack(stage, [new devinuxTextBox({ value: 'Disabled', disabled: true }).render()]);
                    }
                },
                {
                    label: 'readonly',
                    mount: stage => {
                        stack(stage, [new devinuxTextBox({ value: 'Read only', readonly: true }).render()]);
                    }
                },
                {
                    label: 'max length 10',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTextBox({ placeholder: 'Max 10 chars', maxLength: 10 }).render()
                        ]);
                    }
                },
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const box = new devinuxTextBox({
                            placeholder: 'Start typing…',
                            onInput: event => {
                                const target = event.target;
                                setOutput(`value: "${target.value}"`);
                            }
                        });
                        const wrapper = stack(stage, [box.render()]);
                        setOutput = liveOutput(wrapper, 'value: ""');
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian text',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTextBox({ placeholder: 'نام خود را وارد کنید', rtl: true }).render()
                        ]);
                    }
                },
                {
                    label: 'persian filled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTextBox({ value: 'مهدی سبزعلیان', rtl: true }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// CheckBox
const checkboxDemo = {
    id: 'checkbox',
    name: 'CheckBox',
    category: 'Selection',
    icon: 'fa-square-check',
    description: 'Boolean selection with checked, unchecked, indeterminate, disabled and RTL states.',
    code: [
        "import { devinuxCheckBox } from './controls/devinuxCheckBox.js';",
        '',
        'const checkbox = new devinuxCheckBox({',
        "  label: 'Send me the newsletter',",
        '  checked: true',
        '});',
        '',
        'checkbox.on(\'change\', data => console.log(data.checked));',
        'document.body.appendChild(checkbox.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'States',
            examples: [
                {
                    label: 'unchecked',
                    mount: stage => {
                        stack(stage, [new devinuxCheckBox({ label: 'Option A' }).render()]);
                    }
                },
                {
                    label: 'checked',
                    mount: stage => {
                        stack(stage, [new devinuxCheckBox({ label: 'Option B', checked: true }).render()]);
                    }
                },
                {
                    label: 'indeterminate',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBox({ label: 'Select all', indeterminate: true }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled',
                    mount: stage => {
                        stack(stage, [new devinuxCheckBox({ label: 'Disabled', disabled: true }).render()]);
                    }
                },
                {
                    label: 'disabled + checked',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBox({ label: 'Locked on', disabled: true, checked: true }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian label',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBox({ label: 'مرا به خاطر بسپار', rtl: true }).render()
                        ]);
                    }
                },
                {
                    label: 'persian checked',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBox({ label: 'قوانین را می‌پذیرم', checked: true, rtl: true }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        let changes = 0;
                        const checkbox = new devinuxCheckBox({
                            label: 'Toggle me',
                            onChange: () => {
                                changes += 1;
                                setOutput(`checked: ${checkbox.getChecked()} · changes: ${changes}`);
                            }
                        });
                        const wrapper = stack(stage, [checkbox.render()]);
                        setOutput = liveOutput(wrapper, `checked: ${checkbox.getChecked()} · changes: 0`);
                    }
                }
            ]
        }
    ]
};
// RadioBox
const radioGroup = () => ({
    label: 'radio group',
    mount: stage => {
        const name = `demo-radio-${Date.now()}`;
        stack(stage, [
            new devinuxRadioBox({ name, label: 'Option A', value: 'a', checked: true }).render(),
            new devinuxRadioBox({ name, label: 'Option B', value: 'b' }).render(),
            new devinuxRadioBox({ name, label: 'Option C', value: 'c' }).render()
        ]);
    }
});
const radioBoxDemo = {
    id: 'radiobox',
    name: 'RadioBox',
    category: 'Selection',
    icon: 'fa-circle-dot',
    description: 'Single choice control that uses native radio grouping for keyboard and accessibility support.',
    code: [
        "import { devinuxRadioBox } from './controls/devinuxRadioBox.js';",
        '',
        'const radio = new devinuxRadioBox({',
        "  name: 'plan',",
        "  label: 'Pro plan',",
        "  value: 'pro',",
        '  checked: true',
        '});',
        '',
        'document.body.appendChild(radio.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Group',
            examples: [radioGroup()]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'unchecked',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBox({ name: `solo-${Date.now()}`, label: 'Option A', value: 'a' }).render()
                        ]);
                    }
                },
                {
                    label: 'checked',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBox({
                                name: `solo-${Date.now()}`,
                                label: 'Option B',
                                value: 'b',
                                checked: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBox({
                                name: `solo-${Date.now()}`,
                                label: 'Disabled',
                                value: 'c',
                                disabled: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled + checked',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBox({
                                name: `solo-${Date.now()}`,
                                label: 'Locked',
                                value: 'd',
                                checked: true,
                                disabled: true
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian group',
                    mount: stage => {
                        const name = `demo-radio-rtl-${Date.now()}`;
                        stack(stage, [
                            new devinuxRadioBox({ name, label: 'گزینه یک', value: '1', checked: true, rtl: true }).render(),
                            new devinuxRadioBox({ name, label: 'گزینه دو', value: '2', rtl: true }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const name = `demo-radio-live-${Date.now()}`;
                        const make = (label, value, checked = false) => {
                            const radio = new devinuxRadioBox({
                                name,
                                label,
                                value,
                                checked,
                                onChange: () => {
                                    if (radio.getChecked())
                                        setOutput(`selected: ${radio.getValue()}`);
                                }
                            });
                            return radio.render();
                        };
                        const wrapper = stack(stage, [make('One', '1', true), make('Two', '2'), make('Three', '3')]);
                        setOutput = liveOutput(wrapper, 'selected: 1');
                    }
                }
            ]
        }
    ]
};
// CheckBoxList
const checkboxListDemo = {
    id: 'checkboxlist',
    name: 'CheckBoxList',
    category: 'Selection',
    icon: 'fa-list-check',
    description: 'Multi-select list with inline layout, per-item disabled state, RTL and live selected values.',
    code: [
        "import { devinuxCheckBoxList } from './controls/devinuxCheckBoxList.js';",
        '',
        'const list = new devinuxCheckBoxList({',
        '  items: [',
        "    { label: 'Email', value: 'email', checked: true },",
        "    { label: 'SMS', value: 'sms' },",
        "    { label: 'Push', value: 'push', disabled: true }",
        '  ]',
        '});',
        '',
        'document.body.appendChild(list.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Layout',
            examples: [
                {
                    label: 'vertical',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBoxList({
                                items: [
                                    { label: 'Email', value: 'email', checked: true },
                                    { label: 'SMS', value: 'sms' },
                                    { label: 'Push', value: 'push' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'inline',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBoxList({
                                inline: true,
                                items: [
                                    { label: 'Small', value: 'sm', checked: true },
                                    { label: 'Medium', value: 'md' },
                                    { label: 'Large', value: 'lg' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'per-item disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBoxList({
                                items: [
                                    { label: 'Available', value: 'a', checked: true },
                                    { label: 'Available too', value: 'b' },
                                    { label: 'Disabled item', value: 'c', disabled: true }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'all disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBoxList({
                                disabled: true,
                                items: [
                                    { label: 'Option A', value: 'a', checked: true },
                                    { label: 'Option B', value: 'b' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian list',
                    mount: stage => {
                        stack(stage, [
                            new devinuxCheckBoxList({
                                rtl: true,
                                items: [
                                    { label: 'ایمیل', value: 'email', checked: true },
                                    { label: 'پیامک', value: 'sms' },
                                    { label: 'اعلان', value: 'push' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const list = new devinuxCheckBoxList({
                            items: [
                                { label: 'Email', value: 'email', checked: true },
                                { label: 'SMS', value: 'sms' },
                                { label: 'Push', value: 'push' }
                            ],
                            onChange: values => {
                                setOutput(`selected: [${values.join(', ')}]`);
                            }
                        });
                        const wrapper = stack(stage, [list.render()]);
                        setOutput = liveOutput(wrapper, `selected: [${list.getSelectedValues().join(', ')}]`);
                    }
                }
            ]
        }
    ]
};
// ListBox
const listBoxItems = [
    { label: 'Email', value: 'email', icon: 'fa-envelope', description: 'Transactional email' },
    { label: 'SMS', value: 'sms', icon: 'fa-comment-sms', description: 'Text messages' },
    { label: 'Push notification', value: 'push', icon: 'fa-bell', description: 'Browser and mobile push' },
    { label: 'Webhook', value: 'webhook', icon: 'fa-link', description: 'HTTP callbacks' },
    { label: 'Slack', value: 'slack', icon: 'fa-slack', description: 'Channel messages' },
    { label: 'Microsoft Teams', value: 'teams', icon: 'fa-users', description: 'Team chats' },
    { label: 'Database', value: 'database', icon: 'fa-database', description: 'Direct table sync' },
    { label: 'Cloud storage', value: 'storage', icon: 'fa-cloud', description: 'Object storage' },
    { label: 'Audit log', value: 'audit', icon: 'fa-shield', description: 'Security events' },
    { label: 'Analytics', value: 'analytics', icon: 'fa-chart-line', description: 'Usage metrics' },
    { label: 'Legacy FTP', value: 'ftp', icon: 'fa-server', description: 'Deprecated', disabled: true },
    { label: 'Archive', value: 'archive', icon: 'fa-box-archive', description: 'Cold storage' }
];
const listBoxRemoteItems = [
    'Amsterdam', 'Berlin', 'Cairo', 'Chicago', 'Dubai', 'Frankfurt', 'Geneva', 'Hamburg',
    'Istanbul', 'Jakarta', 'Karachi', 'Lisbon', 'London', 'Madrid', 'Milan', 'Moscow',
    'Munich', 'New York', 'Oslo', 'Paris', 'Prague', 'Rome', 'Seoul', 'Shanghai',
    'Singapore', 'Stockholm', 'Sydney', 'Tokyo', 'Toronto', 'Vienna', 'Warsaw', 'Zurich'
].map((city, index) => ({
    label: city,
    value: `city-${index}`,
    icon: 'fa-location-dot',
    description: `Office #${index + 1}`
}));
// A mock server: filters, slices a page and resolves after a short delay.
const listBoxRemoteFetcher = async (context) => {
    await new Promise(resolve => setTimeout(resolve, 450));
    if (context.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }
    const query = context.query.trim().toLowerCase();
    const filtered = query
        ? listBoxRemoteItems.filter(item => item.label.toLowerCase().includes(query) || (item.description ?? '').toLowerCase().includes(query))
        : listBoxRemoteItems;
    const start = (context.page - 1) * context.pageSize;
    return { items: filtered.slice(start, start + context.pageSize), total: filtered.length };
};
const listBoxDemo = {
    id: 'listbox',
    name: 'ListBox',
    category: 'Selection',
    icon: 'fa-rectangle-list',
    description: 'Selectable list with single or multi selection, filtering, an AJAX data source, checkboxes and pagination.',
    code: [
        "import { devinuxListBox } from './controls/devinuxListBox.js';",
        '',
        'const list = new devinuxListBox({',
        "  mode: 'multi',",
        '  pageSize: 5,',
        '  isFilterable: true,',
        '  items: [',
        "    { label: 'Email', value: 'email' },",
        "    { label: 'SMS', value: 'sms' },",
        "    { label: 'Push', value: 'push', disabled: true }",
        '  ],',
        "  selectedValues: ['email']",
        '});',
        '',
        'document.body.appendChild(list.render().get(0)!);',
        '',
        '// AJAX data source: filtering and paging run on the server',
        'const remote = new devinuxListBox({',
        '  isFilterable: true,',
        '  fetcher: async context => {',
        '    const res = await fetch(`/api/cities?q=${context.query}&page=${context.page}`, {',
        '      signal: context.signal',
        '    });',
        '    return res.json(); // { items: ListBoxItem[], total }',
        '  }',
        '});'
    ].join('\n'),
    groups: [
        {
            title: 'Selection modes',
            examples: [
                {
                    label: 'single select',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'single',
                                items: listBoxItems.slice(0, 5),
                                selectedValues: ['email']
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'multi select',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                items: listBoxItems.slice(0, 5),
                                selectedValues: ['email', 'sms']
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Pagination',
            examples: [
                {
                    label: 'paged list',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                items: listBoxItems,
                                pageSize: 4,
                                selectedValues: ['email', 'push']
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'without pager',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'single',
                                items: listBoxItems.slice(0, 4),
                                isPaginational: false,
                                selectedValues: ['webhook']
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'disabled items + all disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                items: listBoxItems.slice(0, 5),
                                selectedValues: ['email'],
                                disabled: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'RTL list',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                rtl: true,
                                items: [
                                    { label: 'ایمیل', value: 'email', description: 'ایمیل تراکنشی', icon: 'fa-envelope' },
                                    { label: 'پیامک', value: 'sms', description: 'پیام متنی', icon: 'fa-comment-sms' },
                                    { label: 'اعلان', value: 'push', description: 'اعلان مرورگر', icon: 'fa-bell' }
                                ],
                                selectedValues: ['email']
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Filtering',
            examples: [
                {
                    label: 'local search',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                isFilterable: true,
                                items: listBoxItems,
                                pageSize: 4,
                                selectedValues: ['email']
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'filter · no paging',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'single',
                                isFilterable: true,
                                isPaginational: false,
                                filterPlaceholder: 'Filter integrations...',
                                items: listBoxItems,
                                selectedValues: ['webhook']
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'AJAX data source',
            examples: [
                {
                    label: 'remote fetcher · server paging',
                    mount: stage => {
                        stack(stage, [
                            new devinuxListBox({
                                mode: 'multi',
                                isFilterable: true,
                                fetcher: listBoxRemoteFetcher,
                                pageSize: 5,
                                filterPlaceholder: 'Search cities...',
                                selectedValues: ['city-0']
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'remote · loading + error log',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const list = new devinuxListBox({
                            mode: 'single',
                            isFilterable: true,
                            fetcher: listBoxRemoteFetcher,
                            pageSize: 5,
                            logger: (level, message) => {
                                setOutput(level === 'error' ? `error: ${message}` : message);
                            }
                        });
                        const wrapper = stack(stage, [list.render()]);
                        setOutput = liveOutput(wrapper, 'loading...');
                    }
                },
                {
                    label: 'remote · search + selection preview',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const list = new devinuxListBox({
                            mode: 'multi',
                            isFilterable: true,
                            fetcher: listBoxRemoteFetcher,
                            pageSize: 4,
                            filterPlaceholder: 'Type to search...',
                            onChange: values => setOutput(`selected: [${values.join(', ')}]`)
                        });
                        const wrapper = stack(stage, [list.render()]);
                        setOutput = liveOutput(wrapper, 'selected: []');
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const list = new devinuxListBox({
                            mode: 'multi',
                            items: listBoxItems.slice(0, 6),
                            pageSize: 6,
                            selectedValues: ['email'],
                            onChange: values => {
                                setOutput(`selected: [${values.join(', ')}]`);
                            }
                        });
                        const wrapper = stack(stage, [list.render()]);
                        setOutput = liveOutput(wrapper, `selected: [${list.getSelectedValues().join(', ')}]`);
                    }
                }
            ]
        }
    ]
};
// MenuBar
const menuBarBasics = () => [
    {
        key: 'file',
        title: 'File',
        icon: 'fa-file',
        items: [
            { key: 'new', title: 'New', icon: 'fa-file-circle-plus', description: 'Create a document', shortcut: 'Ctrl+N' },
            { key: 'open', title: 'Open', icon: 'fa-folder-open', description: 'Open an existing file', shortcut: 'Ctrl+O' },
            { key: 'save', title: 'Save', icon: 'fa-floppy-disk', description: 'Save the document', shortcut: 'Ctrl+S' },
            { line: true },
            { key: 'print', title: 'Print', icon: 'fa-print', shortcut: 'Ctrl+P' },
            { key: 'exit', title: 'Exit', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4' }
        ]
    },
    {
        key: 'edit',
        title: 'Edit',
        icon: 'fa-pen',
        items: [
            { key: 'undo', title: 'Undo', icon: 'fa-rotate-left', shortcut: 'Ctrl+Z' },
            { key: 'redo', title: 'Redo', icon: 'fa-rotate-right', shortcut: 'Ctrl+Y' },
            { line: true },
            { key: 'cut', title: 'Cut', icon: 'fa-scissors', shortcut: 'Ctrl+X' },
            { key: 'copy', title: 'Copy', icon: 'fa-copy', shortcut: 'Ctrl+C' },
            { key: 'paste', title: 'Paste', icon: 'fa-paste', shortcut: 'Ctrl+V' }
        ]
    },
    {
        key: 'view',
        title: 'View',
        icon: 'fa-eye',
        items: [
            { key: 'wrap', title: 'Word wrap', icon: 'fa-text-width', checkable: true, checked: true },
            { key: 'status', title: 'Status bar', icon: 'fa-window-maximize', checkable: true },
            { line: true },
            {
                key: 'zoom',
                title: 'Zoom',
                icon: 'fa-magnifying-glass',
                items: [
                    { key: 'zoom-in', title: 'Zoom in', icon: 'fa-plus', shortcut: 'Ctrl++' },
                    { key: 'zoom-out', title: 'Zoom out', icon: 'fa-minus', shortcut: 'Ctrl+-' },
                    { key: 'zoom-reset', title: 'Reset zoom', icon: 'fa-arrows-rotate' }
                ]
            }
        ]
    },
    {
        key: 'help',
        title: 'Help',
        icon: 'fa-circle-question',
        items: [
            { key: 'docs', title: 'Documentation', icon: 'fa-book', description: 'Open the docs', shortcut: 'F1' },
            { key: 'about', title: 'About Devinux', icon: 'fa-circle-info' }
        ]
    }
];
const menuBarDemo = {
    id: 'menubar',
    name: 'MenuBar',
    category: 'Navigation',
    icon: 'fa-bars',
    description: 'Windows Forms style menu strip with an icon area, label area, descriptions, keyboard shortcuts, separator lines, nested submenus and RTL.',
    code: [
        "import { devinuxMenuBar } from './controls/devinuxMenuBar.js';",
        '',
        'const menu = new devinuxMenuBar({',
        '  items: [',
        '    {',
        "      key: 'file',",
        "      title: 'File',",
        "      icon: 'fa-file',",
        '      items: [',
        "        { title: 'New', icon: 'fa-file-circle-plus', description: 'Create a document', shortcut: 'Ctrl+N' },",
        "        { title: 'Open', icon: 'fa-folder-open', description: 'Open a file', shortcut: 'Ctrl+O' },",
        '        { line: true },',
        "        { title: 'Exit', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4', disabled: true }",
        '      ]',
        '    },',
        "    { title: 'Edit', icon: 'fa-pen', items: [ { title: 'Undo', shortcut: 'Ctrl+Z' } ] },",
        '    {',
        "      title: 'View',",
        "      icon: 'fa-eye',",
        '      items: [',
        "        { title: 'Zoom', items: [",
        "          { title: 'Zoom in', shortcut: 'Ctrl++' },",
        "          { title: 'Zoom out', shortcut: 'Ctrl+-' }",
        '        ] }',
        '      ]',
        '    }',
        '  ]',
        '});',
        '',
        'document.body.appendChild(menu.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Basics',
            examples: [
                {
                    label: 'file / edit / view / help',
                    wide: true,
                    mount: stage => {
                        stack(stage, [new devinuxMenuBar({ items: menuBarBasics() }).render()]);
                    }
                }
            ]
        },
        {
            title: 'Icons, descriptions & shortcuts',
            examples: [
                {
                    label: 'icons + descriptions + shortcuts (press Ctrl+S)',
                    wide: true,
                    mount: stage => {
                        let setOutput = () => undefined;
                        const menu = new devinuxMenuBar({
                            globalShortcuts: true,
                            items: menuBarBasics(),
                            onSelect: (item, path) => setOutput(`selected: ${path.join(' / ')}`),
                            onShortcut: item => setOutput(`shortcut: ${item.title}`)
                        });
                        const wrapper = stack(stage, [menu.render()]);
                        setOutput = liveOutput(wrapper, 'open File, or press Ctrl+S / Ctrl+N');
                    }
                }
            ]
        },
        {
            title: 'Lines & states',
            examples: [
                {
                    label: 'separators and disabled items',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxMenuBar({
                                items: [
                                    {
                                        title: 'Actions',
                                        icon: 'fa-bolt',
                                        items: [
                                            { title: 'Rename', icon: 'fa-i-cursor', shortcut: 'F2' },
                                            { title: 'Duplicate', icon: 'fa-clone', shortcut: 'Ctrl+D' },
                                            { line: true },
                                            { title: 'Move to trash', icon: 'fa-trash', disabled: true },
                                            { title: 'Delete forever', icon: 'fa-trash-can', disabled: true }
                                        ]
                                    },
                                    { title: 'Settings', icon: 'fa-gear', items: [{ title: 'Preferences', icon: 'fa-sliders' }] }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled menu bar',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxMenuBar({
                                disabled: true,
                                items: [
                                    { title: 'File', icon: 'fa-file', items: [{ title: 'New', shortcut: 'Ctrl+N' }] },
                                    { title: 'Edit', icon: 'fa-pen', items: [{ title: 'Undo', shortcut: 'Ctrl+Z' }] }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Nested menu',
            examples: [
                {
                    label: 'three levels deep',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxMenuBar({
                                items: [
                                    {
                                        title: 'Insert',
                                        icon: 'fa-plus',
                                        items: [
                                            {
                                                title: 'Table',
                                                icon: 'fa-table',
                                                items: [
                                                    { title: 'Insert row above', icon: 'fa-arrow-up' },
                                                    { title: 'Insert row below', icon: 'fa-arrow-down' },
                                                    { title: 'Merge cells', icon: 'fa-object-group' },
                                                    {
                                                        title: 'Delete',
                                                        icon: 'fa-trash',
                                                        items: [
                                                            { title: 'Delete row' },
                                                            { title: 'Delete column' },
                                                            { title: 'Delete table' }
                                                        ]
                                                    }
                                                ]
                                            },
                                            { title: 'Image', icon: 'fa-image' },
                                            { title: 'Chart', icon: 'fa-chart-column' }
                                        ]
                                    },
                                    { title: 'Format', icon: 'fa-brush', items: [{ title: 'Bold', shortcut: 'Ctrl+B' }, { title: 'Italic', shortcut: 'Ctrl+I' }] }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'right-to-left',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxMenuBar({
                                rtl: true,
                                ariaLabel: 'نوار منو',
                                items: [
                                    {
                                        title: 'پرونده',
                                        icon: 'fa-file',
                                        items: [
                                            { title: 'جدید', icon: 'fa-file-circle-plus', description: 'ایجاد سند جدید', shortcut: 'Ctrl+N' },
                                            { title: 'باز کردن', icon: 'fa-folder-open', shortcut: 'Ctrl+O' },
                                            { line: true },
                                            { title: 'خروج', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4' }
                                        ]
                                    },
                                    {
                                        title: 'ویرایش',
                                        icon: 'fa-pen',
                                        items: [
                                            { title: 'واگرد', icon: 'fa-rotate-left', shortcut: 'Ctrl+Z' },
                                            { title: 'جستجو', icon: 'fa-magnifying-glass', items: [{ title: 'یافتن' }, { title: 'جایگزینی' }] }
                                        ]
                                    },
                                    { title: 'راهنما', icon: 'fa-circle-question', items: [{ title: 'درباره' }] }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
const contextMenuDemo = {
    id: 'contextmenu',
    name: 'ContextMenu',
    category: 'Navigation',
    icon: 'fa-square-caret-right',
    description: 'Viewport-aware right-click menu with nested items, icons, shortcuts, separators, checkable items and RTL.',
    code: [
        "import { devinuxContextMenu } from './controls/devinuxContextMenu.js';",
        '',
        'const menu = new devinuxContextMenu({',
        '  target: ".demo-canvas",',
        '  items: [',
        "    { key: 'open', title: 'Open', icon: 'folder-open', shortcut: 'Enter' },",
        "    { key: 'copy', title: 'Copy', icon: 'copy', shortcut: 'Ctrl+C' },",
        '    { line: true },',
        "    { key: 'share', title: 'Share', items: [{ title: 'Copy link' }, { title: 'Email' }] },",
        "    { key: 'delete', title: 'Delete', icon: 'trash', disabled: true }",
        '  ],',
        '  onSelect: (item, path) => console.log(path)',
        '});',
        '',
        'menu.render();'
    ].join('\n'),
    groups: [
        {
            title: 'Basics',
            examples: [
                {
                    label: 'right-click this area',
                    wide: true,
                    mount: stage => {
                        const area = create('div', 'demo-example__target');
                        area.textContent = 'Right-click anywhere in this area';
                        stage.appendChild(area);
                        const menu = new devinuxContextMenu({
                            target: area,
                            items: [
                                { key: 'open', title: 'Open', icon: 'folder-open', shortcut: 'Enter' },
                                { key: 'copy', title: 'Copy', icon: 'copy', shortcut: 'Ctrl+C' },
                                { key: 'paste', title: 'Paste', icon: 'paste', shortcut: 'Ctrl+V', disabled: true },
                                { line: true },
                                { key: 'properties', title: 'Properties', icon: 'circle-info' }
                            ],
                            onSelect: (item, path) => console.log('ContextMenu', path)
                        });
                        menu.render();
                    }
                }
            ]
        },
        {
            title: 'Nested menus & states',
            examples: [
                {
                    label: 'nested items and checkable actions',
                    mount: stage => {
                        const area = create('div', 'demo-example__target');
                        area.textContent = 'Right-click for nested actions';
                        stage.appendChild(area);
                        new devinuxContextMenu({
                            target: area,
                            items: [
                                {
                                    key: 'view',
                                    title: 'View',
                                    icon: 'eye',
                                    items: [
                                        { key: 'large', title: 'Large icons', checkable: true },
                                        { key: 'list', title: 'List', checkable: true, checked: true },
                                        { line: true },
                                        { title: 'Refresh', icon: 'rotate' }
                                    ]
                                },
                                { key: 'sort', title: 'Sort by', icon: 'arrow-down-a-z', items: [
                                        { title: 'Name' },
                                        { title: 'Date modified' },
                                        { title: 'Size' }
                                    ] },
                                { line: true },
                                { key: 'delete', title: 'Delete', icon: 'trash', disabled: true }
                            ]
                        }).render();
                    }
                },
                {
                    label: 'RTL context menu',
                    mount: stage => {
                        const area = create('div', 'demo-example__target');
                        area.textContent = 'راست‌کلیک کنید';
                        stage.appendChild(area);
                        new devinuxContextMenu({
                            target: area,
                            rtl: true,
                            ariaLabel: 'منوی زمینه',
                            items: [
                                { title: 'باز کردن', icon: 'folder-open', shortcut: 'Enter' },
                                { title: 'کپی', icon: 'copy', shortcut: 'Ctrl+C' },
                                { line: true },
                                { title: 'اشتراک‌گذاری', icon: 'share-nodes', items: [
                                        { title: 'کپی لینک' },
                                        { title: 'ارسال ایمیل' }
                                    ] }
                            ]
                        }).render();
                    }
                }
            ]
        }
    ]
};
// RadioBoxList
const radioBoxListDemo = {
    id: 'radioboxlist',
    name: 'RadioBoxList',
    category: 'Selection',
    icon: 'fa-list-ul',
    description: 'Single-choice list with inline layout, shared group name, per-item disabled state and RTL.',
    code: [
        "import { devinuxRadioBoxList } from './controls/devinuxRadioBoxList.js';",
        '',
        'const list = new devinuxRadioBoxList({',
        "  name: 'plan',",
        '  items: [',
        "    { label: 'Free', value: 'free' },",
        "    { label: 'Pro', value: 'pro' },",
        "    { label: 'Team', value: 'team', disabled: true }",
        '  ],',
        "  selectedValue: 'pro'",
        '});',
        '',
        'document.body.appendChild(list.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Layout',
            examples: [
                {
                    label: 'vertical',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBoxList({
                                name: `list-${Date.now()}`,
                                selectedValue: 'a',
                                items: [
                                    { label: 'Option A', value: 'a' },
                                    { label: 'Option B', value: 'b' },
                                    { label: 'Option C', value: 'c' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'inline',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBoxList({
                                name: `list-${Date.now()}`,
                                inline: true,
                                selectedValue: 'sm',
                                items: [
                                    { label: 'Small', value: 'sm' },
                                    { label: 'Medium', value: 'md' },
                                    { label: 'Large', value: 'lg' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'per-item disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBoxList({
                                name: `list-${Date.now()}`,
                                selectedValue: 'a',
                                items: [
                                    { label: 'Available', value: 'a' },
                                    { label: 'Available too', value: 'b' },
                                    { label: 'Disabled item', value: 'c', disabled: true }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'all disabled',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBoxList({
                                name: `list-${Date.now()}`,
                                disabled: true,
                                selectedValue: 'a',
                                items: [
                                    { label: 'Option A', value: 'a' },
                                    { label: 'Option B', value: 'b' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian list',
                    mount: stage => {
                        stack(stage, [
                            new devinuxRadioBoxList({
                                name: `list-rtl-${Date.now()}`,
                                rtl: true,
                                selectedValue: '1',
                                items: [
                                    { label: 'گزینه یک', value: '1' },
                                    { label: 'گزینه دو', value: '2' },
                                    { label: 'گزینه سه', value: '3' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const list = new devinuxRadioBoxList({
                            name: `list-live-${Date.now()}`,
                            selectedValue: 'free',
                            items: [
                                { label: 'Free', value: 'free' },
                                { label: 'Pro', value: 'pro' },
                                { label: 'Team', value: 'team' }
                            ],
                            onChange: value => {
                                setOutput(`selected: ${value}`);
                            }
                        });
                        const wrapper = stack(stage, [list.render()]);
                        setOutput = liveOutput(wrapper, 'selected: free');
                    }
                }
            ]
        }
    ]
};
// ComboBox
const remoteCities = [
    'Tehran', 'Shiraz', 'Isfahan', 'Mashhad', 'Tabriz', 'Karaj', 'Qom', 'Ahvaz',
    'Kermanshah', 'Urmia', 'Rasht', 'Zahedan', 'Hamadan', 'Kerman', 'Yazd', 'Ardabil',
    'Bandar Abbas', 'Arak', 'Qazvin', 'Sanandaj', 'Gorgan', 'Sari', 'Bojnord', 'Birjand',
    'Ilam', 'Semnan', 'Shahrekord', 'Yasuj', 'Khorramabad', 'Bushehr', 'Mahabad', 'Maragheh'
];
const fetchCities = async ({ query, page, pageSize, signal }) => {
    await new Promise(resolve => setTimeout(resolve, 400));
    if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }
    const filtered = remoteCities.filter(city => city.toLowerCase().includes(query.toLowerCase()));
    const start = (page - 1) * pageSize;
    return {
        items: filtered.slice(start, start + pageSize).map(city => ({ label: city, value: city.toLowerCase() })),
        total: filtered.length
    };
};
const comboDemo = {
    id: 'combobox',
    name: 'ComboBox',
    category: 'Dropdown',
    icon: 'fa-caret-down',
    description: 'Accessible combobox with local search, server side search (AJAX), page based pagination and RTL.',
    code: [
        "import { devinuxComboBox } from './controls/devinuxComboBox.js';",
        '',
        '// Static list',
        'const combo = new devinuxComboBox({',
        "  placeholder: 'Choose a city',",
        '  searchable: true,',
        '  items: [',
        "    { label: 'Tehran', value: 'tehran' },",
        "    { label: 'Shiraz', value: 'shiraz' }",
        '  ]',
        '});',
        '',
        '// AJAX + pagination',
        'const remote = new devinuxComboBox({',
        "  url: '/api/cities',",
        '  remote: true,',
        '  pageSize: 20,',
        '  queryParam: "q",',
        '  pageParam: "page"',
        '});',
        '',
        'document.body.appendChild(combo.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Sizes',
            examples: [
                {
                    label: 'small',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                size: 'sm',
                                placeholder: 'Small',
                                items: [
                                    { label: 'Option A', value: 'a' },
                                    { label: 'Option B', value: 'b' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'medium',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                size: 'md',
                                placeholder: 'Medium',
                                items: [
                                    { label: 'Option A', value: 'a' },
                                    { label: 'Option B', value: 'b' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'large',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                size: 'lg',
                                placeholder: 'Large',
                                items: [
                                    { label: 'Option A', value: 'a' },
                                    { label: 'Option B', value: 'b' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'States',
            examples: [
                {
                    label: 'placeholder',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                placeholder: 'Select a country',
                                items: [
                                    { label: 'Iran', value: 'ir' },
                                    { label: 'Germany', value: 'de' },
                                    { label: 'Japan', value: 'jp' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'preselected',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                selectedValue: 'de',
                                items: [
                                    { label: 'Iran', value: 'ir' },
                                    { label: 'Germany', value: 'de' },
                                    { label: 'Japan', value: 'jp' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled option',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                placeholder: 'Some options are disabled',
                                items: [
                                    { label: 'Enabled', value: 'a' },
                                    { label: 'Disabled', value: 'b', disabled: true }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'disabled control',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                disabled: true,
                                placeholder: 'Disabled',
                                items: [{ label: 'Option A', value: 'a' }]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Search & remote',
            examples: [
                {
                    label: 'local search',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                searchable: true,
                                placeholder: 'Search a city...',
                                items: remoteCities.slice(0, 14).map(city => ({ label: city, value: city.toLowerCase() }))
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'ajax · infinite scroll',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const combo = new devinuxComboBox({
                            fetcher: fetchCities,
                            pageSize: 6,
                            placeholder: 'Search a city...',
                            onLoad: ({ page, items, total }) => {
                                setOutput(`page ${page} · ${items.length} new · ${combo.getItems().length}/${total ?? '?'} loaded`);
                            }
                        });
                        const wrapper = stack(stage, [combo.render()]);
                        setOutput = liveOutput(wrapper, 'page 0 · 0 loaded');
                    }
                },
                {
                    label: 'ajax · load more',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                fetcher: fetchCities,
                                pageSize: 6,
                                infiniteScroll: false,
                                placeholder: 'Load more button'
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'RTL',
            examples: [
                {
                    label: 'persian list',
                    mount: stage => {
                        stack(stage, [
                            new devinuxComboBox({
                                rtl: true,
                                placeholder: 'شهر را انتخاب کنید',
                                items: [
                                    { label: 'تهران', value: 'tehran' },
                                    { label: 'شیراز', value: 'shiraz' },
                                    { label: 'اصفهان', value: 'isfahan' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const combo = new devinuxComboBox({
                            placeholder: 'Pick one',
                            items: [
                                { label: 'Alpha', value: 'alpha' },
                                { label: 'Beta', value: 'beta' },
                                { label: 'Gamma', value: 'gamma' }
                            ],
                            onChange: value => {
                                setOutput(`value: "${value}"`);
                            }
                        });
                        const wrapper = stack(stage, [combo.render()]);
                        setOutput = liveOutput(wrapper, 'value: ""');
                    }
                }
            ]
        }
    ]
};
// Page
const pageDemo = {
    id: 'page',
    name: 'Page',
    category: 'Layout',
    icon: 'fa-window-restore',
    description: 'Inline or modal page: portal mode renders content only, modal mode adds a header with window controls and a footer for buttons.',
    code: [
        "import { devinuxPage } from './controls/devinuxPage.js';",
        '',
        'const page = new devinuxPage({',
        "  title: 'Edit profile',",
        "  icon: 'user',",
        '  width: 520,',
        '  height: 320,',
        '  radius: 16,',
        '  buttons: [',
        "    { label: 'Cancel', variant: 'ghost' },",
        "    { label: 'Save', icon: 'check' }",
        '  ]',
        '});',
        '',
        '// Inline mount',
        "page.portalTo('#app');",
        '',
        '// Modal mount',
        'page.modalTo();'
    ].join('\n'),
    groups: [
        {
            title: 'Mount modes',
            examples: [
                {
                    label: 'portal · inline',
                    mount: stage => {
                        const holder = create('div', 'demo-page-holder');
                        holder.style.width = '100%';
                        holder.style.maxWidth = '320px';
                        stage.appendChild(holder);
                        new devinuxPage({
                            height: 150,
                            content: '<p style="margin: 0 0 0.5rem;">Mounted inline with <code>portalTo()</code>.</p><p style="margin: 0; color: #6c757d;">No header, footer, backdrop or scroll lock in portal mode.</p>'
                        }).portalTo(holder);
                    }
                },
                {
                    label: 'modal · default',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'Edit profile',
                            icon: 'user',
                            content: '<p style="margin: 0 0 0.5rem;">Opened with <code>modalTo()</code>: backdrop, focus trap and Escape to close.</p><p style="margin: 0; color: #6c757d;">Drag the header to move the window.</p>',
                            buttons: [
                                { label: 'Cancel', variant: 'ghost', onClick: () => page.close() },
                                { label: 'Save', icon: 'check', onClick: () => page.close() }
                            ]
                        });
                        stack(stage, [
                            new devinuxButton({ label: 'Open modal', icon: 'up-right-and-down-left-from-center', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                },
                {
                    label: 'modal · sized + radius',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'Compact dialog',
                            icon: 'sliders',
                            width: 380,
                            height: 260,
                            radius: 24,
                            footerAlign: 'center',
                            content: '<p style="margin: 0;">Fixed 380×260 size with a 24px radius and centered footer.</p>',
                            buttons: [{ label: 'Got it', onClick: () => page.close() }]
                        });
                        stack(stage, [
                            new devinuxButton({ label: 'Open dialog', icon: 'sliders', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Window controls',
            examples: [
                {
                    label: 'close · minimize · maximize · fullscreen',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const page = new devinuxPage({
                            title: 'Window controls',
                            icon: 'window-restore',
                            content: '<p style="margin: 0;">Try minimize, maximize, fullscreen and restore. Their labels and icons update with the current state.</p>',
                            onOpen: () => setOutput('state: open'),
                            onMinimize: () => setOutput('state: minimized'),
                            onMaximize: () => setOutput('state: maximized'),
                            onRestore: () => setOutput('state: open'),
                            onFullscreen: active => setOutput(`state: ${active ? 'fullscreen' : 'open'}`),
                            onClose: () => setOutput('state: closed')
                        });
                        const wrapper = stack(stage, [
                            new devinuxButton({ label: 'Open window', icon: 'window-restore', onClick: () => page.modalTo() }).render()
                        ]);
                        setOutput = liveOutput(wrapper, 'state: closed');
                    }
                },
                {
                    label: 'close only',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'Simple dialog',
                            icon: 'circle-info',
                            minimizable: false,
                            maximizable: false,
                            fullscreenable: false,
                            draggable: false,
                            closeOnBackdrop: false,
                            content: '<p style="margin: 0;">Only the close button is shown. Backdrop clicks and Escape are disabled for this dialog.</p>',
                            closeOnEscape: false,
                            buttons: [{ label: 'Close', variant: 'outline', onClick: () => page.close() }]
                        });
                        stack(stage, [
                            new devinuxButton({ label: 'Open dialog', variant: 'outline', icon: 'circle-info', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                },
                {
                    label: 'rtl page',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'تنظیمات حساب',
                            icon: 'user',
                            rtl: true,
                            width: 420,
                            content: '<p style="margin: 0;">این صفحه راست‌به‌چپ است. دکمه‌های پایین و کنترل‌های پنجره هم با جهت راست‌به‌چپ هماهنگ می‌شوند.</p>',
                            buttons: [
                                { label: 'انصراف', variant: 'ghost', onClick: () => page.close() },
                                { label: 'ذخیره', icon: 'check', onClick: () => page.close() }
                            ]
                        });
                        stack(stage, [
                            new devinuxButton({ label: 'باز کردن صفحه', icon: 'user', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Footer',
            examples: [
                {
                    label: 'addButton()',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'Footer buttons',
                            icon: 'list-check',
                            content: '<p style="margin: 0;">Buttons are added with <code>addButton()</code> and rendered in the default footer area.</p>'
                        });
                        page.addButton({ label: 'Cancel', variant: 'ghost', onClick: () => page.close() });
                        page.addButton({ label: 'Delete', variant: 'danger', icon: 'trash', onClick: () => page.close() });
                        page.addButton({ label: 'Save', icon: 'check', onClick: () => page.close() });
                        stack(stage, [
                            new devinuxButton({ label: 'Open page', icon: 'list-check', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                },
                {
                    label: 'no footer',
                    mount: stage => {
                        const page = new devinuxPage({
                            title: 'Content only',
                            icon: 'align-left',
                            footer: false,
                            height: 180,
                            content: '<p style="margin: 0;">The footer is disabled with <code>footer: false</code>, so the page is content only.</p>'
                        });
                        stack(stage, [
                            new devinuxButton({ label: 'Open page', variant: 'outline', icon: 'align-left', onClick: () => page.modalTo() }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// TabControl
const tabDemo = {
    id: 'tabcontrol',
    name: 'TabControl',
    category: 'Navigation',
    icon: 'fa-table-columns',
    description: 'Accessible tabs where every panel is rendered through a devinuxPage, with lazy loading, keyboard navigation and RTL support.',
    code: [
        "import { devinuxTabControl } from './controls/devinuxTabControl.js';",
        '',
        'const tabs = new devinuxTabControl({',
        '  items: [',
        "    { id: 'overview', label: 'Overview', icon: 'circle-info', content: '<p>Overview</p>' },",
        "    { id: 'settings', label: 'Settings', icon: 'gear', content: '<p>Settings</p>' },",
        "    { id: 'advanced', label: 'Advanced', content: '<p>Advanced</p>', disabled: true }",
        '  ],',
        '  onChange: (item, index) => console.log(index, item.label)',
        '});',
        '',
        'document.body.appendChild(tabs.render().get(0)!);',
        '',
        '// Each tab content is a Page under the hood',
        'const page = tabs.getPage();'
    ].join('\n'),
    groups: [
        {
            title: 'Basics',
            examples: [
                {
                    label: 'three tabs',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTabControl({
                                items: [
                                    { id: 'overview', label: 'Overview', content: '<p style="margin: 0;">Overview content rendered through a <code>devinuxPage</code>.</p>' },
                                    { id: 'settings', label: 'Settings', content: '<p style="margin: 0;">Settings content rendered through a <code>devinuxPage</code>.</p>' },
                                    { id: 'advanced', label: 'Advanced', content: '<p style="margin: 0;">Advanced content rendered through a <code>devinuxPage</code>.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'lazy pages',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const created = [];
                        const tabs = new devinuxTabControl({
                            items: [
                                { id: 'a', label: 'First', content: '<p style="margin: 0;">First page.</p>' },
                                { id: 'b', label: 'Second', content: '<p style="margin: 0;">Second page.</p>' },
                                { id: 'c', label: 'Third', content: '<p style="margin: 0;">Third page.</p>' }
                            ],
                            onPageReady: (_page, item) => {
                                created.push(item.label);
                                setOutput(`pages created: ${created.join(', ')}`);
                            }
                        });
                        const wrapper = stack(stage, [tabs.render()]);
                        setOutput = liveOutput(wrapper, 'pages created: First');
                    }
                },
                {
                    label: 'page instance as content',
                    mount: stage => {
                        const inline = new devinuxPage({
                            width: '100%',
                            height: 120,
                            content: '<p style="margin: 0;">This panel is a <code>devinuxPage</code> instance passed as <code>item.content</code>.</p>'
                        });
                        stack(stage, [
                            new devinuxTabControl({
                                items: [
                                    { id: 'inline', label: 'Inline page', icon: 'file-lines', content: inline },
                                    { id: 'text', label: 'Plain content', content: '<p style="margin: 0;">A string content creates a Page automatically.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Appearance',
            examples: [
                {
                    label: 'icons',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTabControl({
                                items: [
                                    { label: 'Home', icon: 'house', content: '<p style="margin: 0;">Home</p>' },
                                    { label: 'Profile', icon: 'user', content: '<p style="margin: 0;">Profile</p>' },
                                    { label: 'Billing', icon: 'credit-card', content: '<p style="margin: 0;">Billing</p>' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'size sm',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTabControl({
                                size: 'sm',
                                items: [
                                    { label: 'One', content: '<p style="margin: 0;">Small tabs.</p>' },
                                    { label: 'Two', content: '<p style="margin: 0;">Second tab.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'size lg · fill',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTabControl({
                                size: 'lg',
                                fill: true,
                                items: [
                                    { label: 'One', content: '<p style="margin: 0;">Large tabs stretched to fill the row.</p>' },
                                    { label: 'Two', content: '<p style="margin: 0;">Second tab.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'rtl',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTabControl({
                                rtl: true,
                                items: [
                                    { label: 'اطلاعات', icon: 'circle-info', content: '<p style="margin: 0;">محتوای این تب توسط یک Page نمایش داده می‌شود.</p>' },
                                    { label: 'تنظیمات', icon: 'gear', content: '<p style="margin: 0;">تنظیمات حساب کاربری.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const tabs = new devinuxTabControl({
                            items: [
                                { id: 'alpha', label: 'Alpha', content: '<p style="margin: 0;">Alpha</p>' },
                                { id: 'beta', label: 'Beta', content: '<p style="margin: 0;">Beta</p>' },
                                { id: 'gamma', label: 'Gamma', content: '<p style="margin: 0;">Gamma</p>' }
                            ],
                            onChange: (item, index) => setOutput(`index: ${index} · id: ${item.id} · label: ${item.label}`)
                        });
                        const wrapper = stack(stage, [tabs.render()]);
                        setOutput = liveOutput(wrapper, 'index: 0 · id: alpha · label: Alpha');
                    }
                },
                {
                    label: 'add / remove',
                    mount: stage => {
                        let counter = 0;
                        const tabs = new devinuxTabControl({
                            items: [{ id: 'start', label: 'Start', content: '<p style="margin: 0;">Add or remove tabs with the buttons below.</p>' }]
                        });
                        stack(stage, [
                            tabs.render(),
                            new devinuxButton({
                                label: 'Add tab',
                                size: 'sm',
                                variant: 'outline',
                                icon: 'plus',
                                onClick: () => {
                                    counter += 1;
                                    tabs.addItem({
                                        id: `added-${counter}`,
                                        label: `Tab ${counter}`,
                                        content: `<p style="margin: 0;">Dynamically added tab ${counter}.</p>`
                                    });
                                }
                            }).render(),
                            new devinuxButton({
                                label: 'Remove last',
                                size: 'sm',
                                variant: 'ghost',
                                icon: 'minus',
                                onClick: () => {
                                    const items = tabs.getItems();
                                    if (items.length > 1)
                                        tabs.removeItem(items[items.length - 1].id || items.length - 1);
                                }
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// NotifyCenter
const notifyAnchors = ['near', 'center', 'far'];
function notifyTrigger(label, variant, icon, onClick) {
    return new devinuxButton({ label, variant, size: 'sm', icon, onClick }).render();
}
const notifyCenterDemo = {
    id: 'notifycenter',
    name: 'NotifyCenter',
    category: 'Feedback',
    icon: 'fa-bell',
    description: 'Single hub for every system message: toasts, alerts and user notifications with configurable placement, type, icon, color, timing, progress, closable state and RTL.',
    code: [
        "import { devinuxNotifyCenter } from './controls/devinuxNotifyCenter.js';",
        '',
        'const center = new devinuxNotifyCenter({',
        "  vertical: 'near',",
        "  horizontal: 'far',",
        '  timeout: 5000,',
        '  interval: 50,',
        '  progress: true,',
        '  isClosable: true,',
        '  maxVisible: 4',
        '});',
        '',
        "center.success('Changes saved successfully.', { title: 'Saved' });",
        "center.warning('Your session expires in 5 minutes.');",
        "center.error('Could not upload the file.', { title: 'Upload failed', timeout: 0 });",
        "center.alert('Maintenance starts at 22:00.', { source: 'user', icon: 'bullhorn', color: '#f97316' });",
        "center.system('Background sync finished.');",
        '',
        '// Position, close and clear',
        "center.setPosition('far', 'far');",
        'center.close(id);',
        'center.closeAll();'
    ].join('\n'),
    groups: [
        {
            title: 'Types',
            examples: [
                {
                    label: 'success / info',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Success', 'primary', 'circle-check', () => center.success('Changes saved successfully.', { title: 'Saved' })),
                            notifyTrigger('Info', 'outline', 'circle-info', () => center.info('A new toolkit version is available.', { title: 'Update' }))
                        ], 'row');
                    }
                },
                {
                    label: 'warning / error',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Warning', 'outline', 'triangle-exclamation', () => center.warning('Your session expires in 5 minutes.', { title: 'Session' })),
                            notifyTrigger('Error', 'danger', 'circle-xmark', () => center.error('Could not upload the file.', { title: 'Upload failed', timeout: 6000 }))
                        ], 'row');
                    }
                },
                {
                    label: 'alert / system',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5500 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Alert', 'outline', 'bell', () => center.alert('Maintenance starts at 22:00 tonight.', { title: 'Scheduled maintenance' })),
                            notifyTrigger('System', 'ghost', 'gear', () => center.system('Background sync finished.'))
                        ], 'row');
                    }
                }
            ]
        },
        {
            title: 'Content',
            examples: [
                {
                    label: 'title + text',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Titled', 'primary', 'circle-info', () => center.info('The report was exported to your downloads folder.', { title: 'Export complete' })),
                            notifyTrigger('Plain text', 'outline', 'clipboard', () => center.info('Copied to clipboard.'))
                        ], 'row');
                    }
                },
                {
                    label: 'custom icon & color',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Rocket launch', 'outline', 'rocket', () => center.notify({
                                type: 'info',
                                title: 'New message',
                                text: 'Custom orange accent with a rocket icon.',
                                icon: 'rocket',
                                color: '#f97316'
                            }))
                        ], 'row');
                    }
                },
                {
                    label: 'user source',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 5000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('System', 'ghost', 'gear', () => center.system('Automatic backup completed.')),
                            notifyTrigger('User', 'primary', 'user', () => center.user('Profile updated by the user.', { title: 'User action' }))
                        ], 'row');
                    }
                },
                {
                    label: 'clickable',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 6000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Show clickable', 'outline', 'hand-pointer', () => center.info('Click to acknowledge this message.', {
                                title: 'Action required',
                                timeout: 6000,
                                onClick: () => center.success('Message acknowledged.')
                            }))
                        ], 'row');
                    }
                }
            ]
        },
        {
            title: 'Timing',
            examples: [
                {
                    label: 'persistent (timeout 0)',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 0 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Persistent', 'outline', 'thumbtack', () => center.warning('This message stays until it is closed.', { title: 'Persistent' }))
                        ], 'row');
                    }
                },
                {
                    label: 'auto close, no close button',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 2000 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('2 seconds', 'outline', 'stopwatch', () => center.info('Closes by itself in 2 seconds.', { title: 'Auto close', isClosable: false }))
                        ], 'row');
                    }
                },
                {
                    label: 'no progress bar',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 4000, progress: false });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Without progress', 'outline', 'ban', () => center.success('Duration without a progress bar.', { title: 'No progress' }))
                        ], 'row');
                    }
                },
                {
                    label: 'custom interval (20 ms)',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 4000, interval: 20 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Fast tick', 'outline', 'gauge', () => center.notify({
                                type: 'info',
                                title: 'Custom interval',
                                text: 'Fast tick: 20 ms progress updates.',
                                timeout: 4000,
                                interval: 20
                            }))
                        ], 'row');
                    }
                },
                {
                    label: 'pause on hover',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ timeout: 6000, pauseOnHover: true });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('Hover to pause', 'outline', 'pause', () => center.info('Hover to pause the countdown.', { title: 'Pause on hover' }))
                        ], 'row');
                    }
                }
            ]
        },
        {
            title: 'Position (vertical / horizontal anchors)',
            examples: notifyAnchors.flatMap(vertical => notifyAnchors.map(horizontal => ({
                label: `vertical ${vertical} · horizontal ${horizontal}`,
                mount: (stage) => {
                    const center = new devinuxNotifyCenter({ vertical, horizontal, timeout: 3500 });
                    center.mount(document.body);
                    registerCleanup(() => center.destroy());
                    stack(stage, [
                        notifyTrigger('Notify', 'outline', 'location-crosshairs', () => center.info(`Placement: vertical ${vertical}, horizontal ${horizontal}.`, { title: 'Position', timeout: 3500 }))
                    ], 'row');
                }
            })))
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'close & clear',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ vertical: 'near', horizontal: 'near', timeout: 0, maxVisible: 4 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        let setOutput = () => undefined;
                        let lastId = '';
                        const wrapper = stack(stage, [
                            notifyTrigger('Show', 'primary', 'bell', () => {
                                lastId = center.info('Persistent notification until closed.', { title: 'Closable', timeout: 0 });
                                setOutput(`open: ${center.count()} · id: ${lastId}`);
                            }),
                            notifyTrigger('Close last', 'outline', 'xmark', () => {
                                const closed = lastId ? center.close(lastId) : false;
                                setOutput(closed ? `closed ${lastId} · open: ${center.count()}` : 'nothing to close');
                            }),
                            notifyTrigger('Close all', 'ghost', 'trash', () => {
                                center.closeAll();
                                lastId = '';
                                setOutput('open: 0');
                            })
                        ]);
                        setOutput = liveOutput(wrapper, 'open: 0');
                    }
                },
                {
                    label: 'max visible (3)',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ vertical: 'near', horizontal: 'far', timeout: 0, maxVisible: 3 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        let setOutput = () => undefined;
                        let total = 0;
                        const wrapper = stack(stage, [
                            notifyTrigger('Add message', 'primary', 'plus', () => {
                                total += 1;
                                center.info(`Message number ${total}.`, { title: `Notification ${total}`, timeout: 0 });
                                setOutput(`open: ${center.count()} · added: ${total}`);
                            }),
                            notifyTrigger('Clear', 'ghost', 'trash', () => {
                                center.closeAll();
                                setOutput(`open: ${center.count()} · added: ${total}`);
                            })
                        ]);
                        setOutput = liveOutput(wrapper, 'open: 0 · added: 0');
                    }
                },
                {
                    label: 'RTL (Persian)',
                    mount: stage => {
                        const center = new devinuxNotifyCenter({ vertical: 'near', horizontal: 'far', rtl: true, timeout: 4500 });
                        center.mount(document.body);
                        registerCleanup(() => center.destroy());
                        stack(stage, [
                            notifyTrigger('ذخیره شد', 'primary', 'circle-check', () => center.success('تغییرات با موفقیت ذخیره شد.', { title: 'ذخیره شد' })),
                            notifyTrigger('کاربر', 'outline', 'user', () => center.user('نظر شما ثبت شد و در انتظار بررسی است.', { title: 'کاربر' }))
                        ], 'row');
                    }
                }
            ]
        }
    ]
};
// Slider
const slideImage = (color, label) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='800' height='360'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stop-color='${color}'/>
          <stop offset='1' stop-color='#111827'/>
        </linearGradient>
      </defs>
      <rect width='800' height='360' fill='url(#g)'/>
      <text x='400' y='192' font-family='sans-serif' font-size='44' fill='white' text-anchor='middle'>${label}</text>
    </svg>`)}`;
const slideItems = [
    { title: 'First slide', caption: 'Height follows the content', content: '<p style="margin: 0;">Every item can be plain content, an image or both.</p>' },
    { title: 'Second slide', caption: 'Arrows and bullets', content: '<p style="margin: 0;">Use <code>next()</code> and <code>prev()</code> or the controls.</p>' },
    { title: 'Third slide', caption: 'Autoplay with progress', content: '<p style="margin: 0;">The timer bar always matches the interval.</p>' }
];
const imageItems = [
    { image: slideImage('#2563eb', 'Slide 1'), alt: 'Blue slide', title: 'Blue', caption: 'Image slider' },
    { image: slideImage('#db2777', 'Slide 2'), alt: 'Pink slide', title: 'Pink', caption: 'Image slider' },
    { image: slideImage('#059669', 'Slide 3'), alt: 'Green slide', title: 'Green', caption: 'Image slider' }
];
const sliderDemo = {
    id: 'slider',
    name: 'Slider',
    category: 'Media',
    icon: 'fa-images',
    description: 'Item based slider with four directions, relative or absolute positioning, bullets, arrows, autoplay, hover pause and a timer progress bar.',
    code: [
        "import { devinuxSlider } from './controls/devinuxSlider.js';",
        '',
        'const slider = new devinuxSlider({',
        "  direction: 'left',",
        "  position: 'relative',",
        '  interval: 5000,',
        '  progress: true,',
        '  pauseOnHover: true,',
        '  items: [',
        "    { image: '/one.jpg', title: 'One', caption: 'First slide' },",
        "    { image: '/two.jpg', title: 'Two', caption: 'Second slide' }",
        '  ]',
        '});',
        '',
        'document.body.appendChild(slider.render().get(0)!);',
        'slider.next();',
        'slider.pause();'
    ].join('\n'),
    groups: [
        {
            title: 'Content & sizing',
            examples: [
                {
                    label: 'content items · auto height',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: slideItems, autoplay: false }).render()]);
                    }
                },
                {
                    label: 'image slider',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({
                                height: 220,
                                autoplay: false,
                                items: [
                                    ...imageItems,
                                    {
                                        image: slideImage('#0f172a', ''),
                                        alt: 'Dark slide',
                                        content: '<p style="margin: 0; font-weight: 600;">Content floats over the image</p>'
                                    }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'short vs tall content',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({
                                autoplay: false,
                                items: [
                                    { title: 'Short', content: '<p style="margin: 0;">One line of content.</p>' },
                                    { title: 'Tall', content: '<p style="margin: 0;">A taller slide.</p><p style="margin: 0.75rem 0 0;">The viewport grows to fit the tallest item, so nothing gets clipped.</p><p style="margin: 0.75rem 0 0;">Switch slides to compare.</p>' }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Direction',
            examples: [
                {
                    label: 'left · right',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({ items: slideItems, direction: 'left', autoplay: false, height: 200 }).render(),
                            new devinuxSlider({ items: slideItems, direction: 'right', autoplay: false, height: 200 }).render()
                        ]);
                    }
                },
                {
                    label: 'up · down',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({ items: slideItems, direction: 'up', autoplay: false, height: 210 }).render(),
                            new devinuxSlider({ items: slideItems, direction: 'down', autoplay: false, height: 210 }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Position',
            examples: [
                {
                    label: 'relative · slide',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, position: 'relative', height: 200, autoplay: false }).render()]);
                    }
                },
                {
                    label: 'absolute · fade',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, position: 'absolute', height: 200, autoplay: false }).render()]);
                    }
                }
            ]
        },
        {
            title: 'Bullets & arrows',
            examples: [
                {
                    label: 'bullet positions',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({ items: imageItems, bulletPosition: 'bottom', height: 190, autoplay: false }).render(),
                            new devinuxSlider({ items: imageItems, bulletPosition: 'top', height: 190, autoplay: false }).render(),
                            new devinuxSlider({ items: imageItems, bulletPosition: 'start', arrows: false, height: 230, autoplay: false }).render(),
                            new devinuxSlider({ items: imageItems, bulletPosition: 'end', arrows: false, height: 230, autoplay: false }).render()
                        ]);
                    }
                },
                {
                    label: 'bullet shapes',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({ items: imageItems, bulletShape: 'dot', height: 190, autoplay: false }).render(),
                            new devinuxSlider({ items: imageItems, bulletShape: 'bar', height: 190, autoplay: false }).render(),
                            new devinuxSlider({ items: imageItems, bulletShape: 'number', height: 190, autoplay: false }).render()
                        ]);
                    }
                },
                {
                    label: 'no arrows · no bullets',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, arrows: false, bullets: false, height: 160, autoplay: false }).render()]);
                    }
                }
            ]
        },
        {
            title: 'Autoplay',
            examples: [
                {
                    label: 'interval + progress · hover to pause',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, interval: 2500, progress: true, height: 180 }).render()]);
                    }
                },
                {
                    label: 'timeout · no progress',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, timeout: 1500, progress: false, interval: 3000, height: 180 }).render()]);
                    }
                },
                {
                    label: 'autoplay off',
                    mount: stage => {
                        stack(stage, [new devinuxSlider({ items: imageItems, autoplay: false, height: 180 }).render()]);
                    }
                }
            ]
        },
        {
            title: 'Interactions',
            examples: [
                {
                    label: 'next / prev buttons',
                    mount: stage => {
                        const slider = new devinuxSlider({ items: imageItems, autoplay: false, height: 180 });
                        stack(stage, [
                            slider.render(),
                            new devinuxButton({ label: 'Prev', icon: 'arrow-left', size: 'sm', variant: 'outline', onClick: () => slider.prev() }).render(),
                            new devinuxButton({ label: 'Next', icon: 'arrow-right', size: 'sm', variant: 'outline', onClick: () => slider.next() }).render()
                        ]);
                    }
                },
                {
                    label: 'live output',
                    mount: stage => {
                        let setOutput = () => undefined;
                        const slider = new devinuxSlider({
                            items: slideItems,
                            autoplay: false,
                            onChange: (item, index) => setOutput(`index: ${index} · ${item.title}`)
                        });
                        const wrapper = stack(stage, [slider.render()]);
                        setOutput = liveOutput(wrapper, 'index: 0 · First slide');
                    }
                },
                {
                    label: 'rtl',
                    mount: stage => {
                        stack(stage, [
                            new devinuxSlider({
                                rtl: true,
                                height: 180,
                                items: [
                                    { title: 'اسلاید اول', caption: 'محتوای فارسی', image: slideImage('#7c3aed', 'اول') },
                                    { title: 'اسلاید دوم', caption: 'جهت حرکت از راست', image: slideImage('#0891b2', 'دوم') }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// GridView
const gridImage = (color, label) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='80'>
      <rect width='120' height='80' fill='${color}'/>
      <text x='60' y='48' font-family='sans-serif' font-size='16' fill='white' text-anchor='middle'>${label}</text>
    </svg>`)}`;
const gridRows = [
    { id: 1, name: 'Laptop', price: 1200, status: 'active', category: 'Electronics' },
    { id: 2, name: 'Mouse', price: 25, status: 'active', category: 'Accessories' },
    { id: 3, name: 'Keyboard', price: 75, status: 'inactive', category: 'Accessories' },
    { id: 4, name: 'Monitor', price: 350, status: 'active', category: 'Electronics' },
    { id: 5, name: 'Chair', price: 150, status: 'inactive', category: 'Furniture' },
    { id: 6, name: 'Desk', price: 400, status: 'active', category: 'Furniture' },
    { id: 7, name: 'Headphones', price: 90, status: 'active', category: 'Electronics' },
    { id: 8, name: 'Webcam', price: 60, status: 'inactive', category: 'Electronics' }
];
const gridAvatar = (initials, color) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'>
      <rect width='40' height='40' rx='20' fill='${color}'/>
      <text x='20' y='26' font-family='sans-serif' font-size='15' fill='white' text-anchor='middle'>${initials}</text>
    </svg>`)}`;
const gridWideRows = [
    { id: 1, avatar: gridAvatar('SA', '#6366f1'), name: 'Sara Ahmadi', email: 'sara@devinux.io', role: 'Frontend Lead', team: 'Platform', progress: 92, rating: 5, status: 'active', price: 4200, joined: '2021-03-14', country: 'Iran', projects: 18, score: 96, active: true },
    { id: 2, avatar: gridAvatar('MR', '#0ea5e9'), name: 'Mohammad Rezaei', email: 'mohammad@devinux.io', role: 'Backend Engineer', team: 'Core', progress: 68, rating: 4, status: 'active', price: 3600, joined: '2022-07-02', country: 'Iran', projects: 12, score: 84, active: true },
    { id: 3, avatar: gridAvatar('NK', '#10b981'), name: 'Niloofar Karimi', email: 'niloofar@devinux.io', role: 'Product Designer', team: 'Design', progress: 45, rating: 4, status: 'pending', price: 3100, joined: '2023-01-19', country: 'Iran', projects: 9, score: 71, active: true },
    { id: 4, avatar: gridAvatar('AH', '#f59e0b'), name: 'Amir Hosseini', email: 'amir@devinux.io', role: 'DevOps Engineer', team: 'Platform', progress: 100, rating: 5, status: 'active', price: 3900, joined: '2020-11-05', country: 'Iran', projects: 21, score: 98, active: true },
    { id: 5, avatar: gridAvatar('ZM', '#ef4444'), name: 'Zahra Moradi', email: 'zahra@devinux.io', role: 'QA Engineer', team: 'Quality', progress: 23, rating: 3, status: 'inactive', price: 2400, joined: '2024-02-27', country: 'Iran', projects: 5, score: 58, active: false },
    { id: 6, avatar: gridAvatar('RK', '#8b5cf6'), name: 'Reza Khosravi', email: 'reza@devinux.io', role: 'Data Analyst', team: 'Insights', progress: 77, rating: 4, status: 'active', price: 3300, joined: '2022-09-12', country: 'Iran', projects: 14, score: 88, active: true },
    { id: 7, avatar: gridAvatar('MS', '#ec4899'), name: 'Maryam Sadeghi', email: 'maryam@devinux.io', role: 'Project Manager', team: 'Delivery', progress: 56, rating: 4, status: 'pending', price: 4100, joined: '2021-06-30', country: 'Iran', projects: 16, score: 79, active: true },
    { id: 8, avatar: gridAvatar('HD', '#14b8a6'), name: 'Hamid Dehghani', email: 'hamid@devinux.io', role: 'Mobile Developer', team: 'Apps', progress: 88, rating: 5, status: 'active', price: 3500, joined: '2023-04-08', country: 'Iran', projects: 11, score: 91, active: true },
    { id: 9, avatar: gridAvatar('FN', '#f97316'), name: 'Fatemeh Nazari', email: 'fatemeh@devinux.io', role: 'Support Lead', team: 'Success', progress: 34, rating: 3, status: 'inactive', price: 2200, joined: '2024-05-21', country: 'Iran', projects: 7, score: 62, active: false },
    { id: 10, avatar: gridAvatar('BK', '#64748b'), name: 'Babak Kazemi', email: 'babak@devinux.io', role: 'Security Engineer', team: 'Core', progress: 81, rating: 5, status: 'active', price: 4500, joined: '2019-12-03', country: 'Iran', projects: 19, score: 94, active: true }
];
const gridProductImage = (color, label) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop stop-color='${color}'/><stop offset='1' stop-color='#111827'/></linearGradient></defs>
      <rect width='72' height='72' rx='16' fill='url(#g)'/>
      <circle cx='36' cy='28' r='13' fill='rgba(255,255,255,.84)'/>
      <path d='M19 58c3-12 10-18 17-18s14 6 17 18' fill='rgba(255,255,255,.56)'/>
      <text x='36' y='68' font-family='sans-serif' font-size='8' fill='white' text-anchor='middle'>${label}</text>
    </svg>`)}`;
const gridProductRows = [
    { id: 1, image: gridProductImage('#6366f1', 'PRO'), avatar: gridAvatar('SA', '#6366f1'), name: 'Pro Dashboard Kit', category: 'UI Kit', price: 129, discount: 24, rating: 4.8, progress: 92, status: 'active', stock: true, sales: 1842, updated: '2026-12-18', owner: 'Sara Ahmadi' },
    { id: 2, image: gridProductImage('#0ea5e9', 'GRID'), avatar: gridAvatar('MR', '#0ea5e9'), name: 'GridView Enterprise', category: 'Data', price: 249, discount: 18, rating: 4.6, progress: 78, status: 'active', stock: true, sales: 1260, updated: '2026-12-16', owner: 'Mohammad Rezaei' },
    { id: 3, image: gridProductImage('#10b981', 'RTL'), avatar: gridAvatar('NK', '#10b981'), name: 'Persian RTL Pack', category: 'Localization', price: 89, discount: 35, rating: 4.9, progress: 64, status: 'pending', stock: true, sales: 978, updated: '2026-12-14', owner: 'Niloofar Karimi' },
    { id: 4, image: gridProductImage('#f59e0b', 'DATE'), avatar: gridAvatar('AH', '#f59e0b'), name: 'Jalali DatePicker', category: 'Input', price: 59, discount: 12, rating: 4.4, progress: 48, status: 'active', stock: false, sales: 744, updated: '2026-12-11', owner: 'Amir Hosseini' },
    { id: 5, image: gridProductImage('#ef4444', 'DOCK'), avatar: gridAvatar('ZM', '#ef4444'), name: 'DockManager Pro', category: 'Layout', price: 319, discount: 8, rating: 4.7, progress: 86, status: 'active', stock: true, sales: 531, updated: '2026-12-09', owner: 'Zahra Moradi' },
    { id: 6, image: gridProductImage('#8b5cf6', 'THEME'), avatar: gridAvatar('RK', '#8b5cf6'), name: 'Midnight Theme', category: 'Theme', price: 39, discount: 42, rating: 4.2, progress: 31, status: 'inactive', stock: false, sales: 412, updated: '2026-12-04', owner: 'Reza Khosravi' },
    { id: 7, image: gridProductImage('#ec4899', 'FORM'), avatar: gridAvatar('MS', '#ec4899'), name: 'Form Controls Pack', category: 'Forms', price: 149, discount: 20, rating: 4.5, progress: 73, status: 'pending', stock: true, sales: 856, updated: '2026-11-29', owner: 'Maryam Sadeghi' },
    { id: 8, image: gridProductImage('#14b8a6', 'ICON'), avatar: gridAvatar('HD', '#14b8a6'), name: 'Enterprise Icon Set', category: 'Assets', price: 79, discount: 15, rating: 4.8, progress: 97, status: 'active', stock: true, sales: 2134, updated: '2026-11-22', owner: 'Hamid Dehghani' }
];
const treeViewDemo = {
    id: 'treeview',
    name: 'TreeView',
    category: 'Navigation',
    icon: 'fa-sitemap',
    description: 'Hierarchical tree with selection, checkboxes, keyboard navigation and remote AJAX/lazy loading.',
    code: [
        "import { devinuxTreeView } from './controls/devinuxTreeView.js';",
        '',
        'const tree = new devinuxTreeView({',
        '  url: "/api/tree",',
        '  ajax: true,',
        '  params: { tenantId: "main" },',
        '  onLoad: meta => console.log(meta.parentId, meta.nodes)',
        '});',
        '',
        'document.body.appendChild(tree.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Basics',
            examples: [
                {
                    label: 'local tree · selection',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTreeView({
                                items: [
                                    {
                                        id: 'src',
                                        text: 'src',
                                        icon: 'folder',
                                        expanded: true,
                                        children: [
                                            { id: 'controls', text: 'controls', icon: 'folder', expanded: true, children: [
                                                    { id: 'button', text: 'devinuxButton.ts', icon: 'file-code' },
                                                    { id: 'treeview', text: 'devinuxTreeView.ts', icon: 'file-code' }
                                                ] },
                                            { id: 'styles', text: 'styles', icon: 'folder', children: [
                                                    { id: 'default-scss', text: 'default.scss', icon: 'file-code' }
                                                ] }
                                        ]
                                    },
                                    { id: 'package', text: 'package.json', icon: 'file-code' },
                                    { id: 'readme', text: 'README.md', icon: 'file-lines' }
                                ],
                                expandedIds: ['src', 'controls'],
                                selectedId: 'treeview'
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'checkboxes · cascade',
                    mount: stage => {
                        stack(stage, [
                            new devinuxTreeView({
                                showCheckboxes: true,
                                cascadeCheck: true,
                                checkedIds: ['button'],
                                items: [
                                    {
                                        id: 'project',
                                        text: 'Project',
                                        icon: 'folder',
                                        expanded: true,
                                        children: [
                                            { id: 'button', text: 'Button', icon: 'hand-pointer', checked: true },
                                            { id: 'grid', text: 'GridView', icon: 'table' },
                                            { id: 'tree', text: 'TreeView', icon: 'sitemap' }
                                        ]
                                    }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'AJAX',
            examples: [
                {
                    label: 'remote root + lazy branches',
                    mount: stage => {
                        const fetcher = async (context) => {
                            await new Promise(resolve => setTimeout(resolve, 350));
                            if (context.signal.aborted)
                                throw new DOMException('Aborted', 'AbortError');
                            if (!context.node) {
                                return [
                                    { id: 'customers', text: 'Customers', icon: 'users', lazy: true, badge: 3 },
                                    { id: 'orders', text: 'Orders', icon: 'cart-shopping', lazy: true },
                                    { id: 'settings', text: 'Settings', icon: 'gear' }
                                ];
                            }
                            if (context.node.id === 'customers') {
                                return [
                                    { id: 'acme', text: 'Acme Corp', icon: 'building', lazy: true },
                                    { id: 'globex', text: 'Globex', icon: 'building', lazy: true }
                                ];
                            }
                            if (context.node.id === 'acme' || context.node.id === 'globex') {
                                return [
                                    { id: `${context.node.id}-contact`, text: 'Primary contact', icon: 'user' },
                                    { id: `${context.node.id}-contract`, text: 'Contract.pdf', icon: 'file-pdf' }
                                ];
                            }
                            return [
                                { id: `${context.node.id}-open`, text: 'Open', icon: 'folder-open' },
                                { id: `${context.node.id}-closed`, text: 'Closed', icon: 'folder' }
                            ];
                        };
                        stack(stage, [
                            new devinuxTreeView({
                                ajax: true,
                                fetcher,
                                loadingText: 'Loading branches...',
                                onLoad: meta => console.log('TreeView loaded', meta.parentId, meta.nodes)
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'RTL AJAX tree',
                    mount: stage => {
                        const fetcher = async (context) => {
                            await new Promise(resolve => setTimeout(resolve, 300));
                            if (context.signal.aborted)
                                throw new DOMException('Aborted', 'AbortError');
                            if (!context.node) {
                                return [
                                    { id: 'root-a', text: 'سندهای پروژه', icon: 'folder', lazy: true },
                                    { id: 'root-b', text: 'تنظیمات', icon: 'gear' }
                                ];
                            }
                            return [
                                { id: `${context.node.id}-1`, text: 'گزارش سالانه.pdf', icon: 'file-pdf' },
                                { id: `${context.node.id}-2`, text: 'دادهها.json', icon: 'file-code' }
                            ];
                        };
                        stack(stage, [
                            new devinuxTreeView({
                                ajax: true,
                                fetcher,
                                rtl: true,
                                loadingText: 'در حال بارگذاری...',
                                emptyText: 'موردی یافت نشد'
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
const gridViewDemo = {
    id: 'gridview',
    name: 'GridView',
    category: 'Data',
    icon: 'fa-table',
    description: 'Data grid with columns, grouping, sorting, filtering, tree view, paging and AJAX loading.',
    code: [
        "import { devinuxGridView } from './controls/devinuxGridView.js';",
        '',
        'const grid = new devinuxGridView({',
        "  columns: [",
        "    { key: 'name', header: 'Name', sortable: true, filterable: true, fill: true },",
        "    { key: 'price', header: 'Price', type: 'number', align: 'right', sortable: true },",
        "    { key: 'status', header: 'Status', align: 'center' }",
        '  ],',
        "  rows: data,",
        '  pageSize: 10,',
        '  isSortable: true,',
        '  isFilterable: true,',
        '  isPaginational: true',
        '});',
        '',
        'document.body.appendChild(grid.render().get(0)!);'
    ].join('\n'),
    groups: [
        {
            title: 'Basics',
            examples: [
                {
                    label: 'default grid · paging',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Name', sortable: true, filterable: true, fill: true },
                                    { key: 'price', header: 'Price', type: 'number', align: 'right', sortable: true },
                                    { key: 'status', header: 'Status', align: 'center' }
                                ],
                                rows: gridRows,
                                pageSize: 5,
                                isPaginational: true,
                                isSortable: true,
                                isFilterable: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'checkboxes · row numbers',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Name', fill: true },
                                    { key: 'price', header: 'Price', type: 'number', align: 'right' },
                                    { key: 'status', header: 'Status', align: 'center' }
                                ],
                                rows: gridRows,
                                showCheckbox: true,
                                showRowNumbers: true,
                                onRowSelect: (row, selected) => console.log('selected', row.name, selected)
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Sorting & filtering',
            examples: [
                {
                    label: 'local sort + filter',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Name', sortable: true, filterable: true, fill: true },
                                    { key: 'price', header: 'Price', type: 'number', align: 'right', sortable: true },
                                    { key: 'category', header: 'Category', sortable: true, filterable: true },
                                    { key: 'status', header: 'Status', align: 'center' }
                                ],
                                rows: gridRows,
                                pageSize: 4,
                                isSortable: true,
                                isFilterable: true,
                                isPaginational: true
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Grouping & tree',
            examples: [
                {
                    label: 'column grouping',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Name', group: 'Product', fill: true },
                                    { key: 'price', header: 'Price', group: 'Product', type: 'number', align: 'right' },
                                    { key: 'category', header: 'Category', group: 'Meta' },
                                    { key: 'status', header: 'Status', group: 'Meta', align: 'center' }
                                ],
                                rows: gridRows,
                                isColumnGrouping: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'tree view',
                    mount: stage => {
                        const treeRows = [
                            { id: 1, name: 'Electronics', price: 0, category: '', status: '', parentId: undefined },
                            { id: 2, name: 'Laptop', price: 1200, category: 'Electronics', status: 'active', parentId: 1 },
                            { id: 3, name: 'Mouse', price: 25, category: 'Electronics', status: 'active', parentId: 1 },
                            { id: 4, name: 'Furniture', price: 0, category: '', status: '', parentId: undefined },
                            { id: 5, name: 'Chair', price: 150, category: 'Furniture', status: 'inactive', parentId: 4 }
                        ];
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Name', treeview: true, fill: true },
                                    { key: 'price', header: 'Price', type: 'number', align: 'right' },
                                    { key: 'status', header: 'Status', align: 'center' }
                                ],
                                rows: treeRows,
                                rowKey: 'id',
                                allowTree: true,
                                isPaginational: false
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Formatting & footer',
            examples: [
                {
                    label: 'value formatter + footer sum',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Product', fill: true },
                                    {
                                        key: 'price',
                                        header: 'Price',
                                        type: 'number',
                                        align: 'right',
                                        sortable: true,
                                        formatter: value => `$${Number(value).toLocaleString('en-US')}`,
                                        footer: rows => `Total: $${rows.reduce((sum, row) => sum + (Number(row.price) || 0), 0).toLocaleString('en-US')}`
                                    },
                                    {
                                        key: 'status',
                                        header: 'Status',
                                        align: 'center',
                                        type: 'badge',
                                        badges: { active: 'success', inactive: 'muted' }
                                    }
                                ],
                                rows: gridRows,
                                isFooter: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'footer with counts',
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'name', header: 'Product', fill: true },
                                    { key: 'category', header: 'Category' },
                                    {
                                        key: 'price',
                                        header: 'Price',
                                        type: 'number',
                                        align: 'right',
                                        formatter: value => `$${Number(value).toLocaleString('en-US')}`,
                                        footer: rows => `${rows.length} items`
                                    },
                                    {
                                        key: 'status',
                                        header: 'Status',
                                        align: 'center',
                                        type: 'badge',
                                        badges: { active: 'success', inactive: 'muted' },
                                        footer: rows => `${rows.filter(row => row.status === 'active').length} active`
                                    }
                                ],
                                rows: gridRows,
                                isFooter: true
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Wide grid · rich cells',
            examples: [
                {
                    label: 'many columns · avatar, rating, progress',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'avatar', header: '', type: 'avatar', width: 44, align: 'center', sortable: false, filterable: false },
                                    { key: 'name', header: 'Name', group: 'Member', fixed: 'both', width: 170, treeview: false },
                                    { key: 'email', header: 'Email', group: 'Member', width: 210 },
                                    { key: 'role', header: 'Role', group: 'Member', width: 160 },
                                    { key: 'team', header: 'Team', group: 'Member', width: 110 },
                                    { key: 'progress', header: 'Progress', type: 'progress', align: 'center', width: 140, group: 'Metrics' },
                                    { key: 'rating', header: 'Rating', type: 'rating', max: 5, align: 'center', width: 120, group: 'Metrics' },
                                    { key: 'score', header: 'Score', type: 'number', align: 'right', width: 90, group: 'Metrics' },
                                    { key: 'projects', header: 'Projects', type: 'number', align: 'right', width: 100, group: 'Metrics' },
                                    { key: 'price', header: 'Revenue', type: 'number', align: 'right', width: 120, group: 'Finance', formatter: value => `$${value.toLocaleString('en-US')}`, footer: rows => `$${rows.reduce((sum, row) => sum + row.price, 0).toLocaleString('en-US')}` },
                                    { key: 'status', header: 'Status', type: 'badge', align: 'center', width: 110, group: 'Finance', badges: { active: 'success', pending: 'warning', inactive: 'muted' } },
                                    { key: 'active', header: 'On', type: 'boolean', align: 'center', width: 70, group: 'Finance' },
                                    { key: 'joined', header: 'Joined', type: 'date', align: 'center', width: 120, group: 'Finance' },
                                    { key: 'country', header: 'Country', width: 110, group: 'Finance' }
                                ],
                                rows: gridWideRows,
                                pageSize: 10,
                                showRowNumbers: true,
                                isColumnGrouping: true,
                                isSortable: true,
                                isFilterable: true,
                                isFooter: true,
                                isColumnReordering: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'tree grid with progress + rating',
                    wide: true,
                    mount: stage => {
                        const treeRows = [
                            { id: 1, avatar: gridAvatar('DV', '#6366f1'), name: 'Devinux Platform', progress: 76, rating: 5, price: 0, parentId: undefined, status: 'active' },
                            { id: 2, avatar: gridAvatar('FE', '#0ea5e9'), name: 'Frontend', progress: 92, rating: 5, price: 4200, parentId: 1, status: 'active' },
                            { id: 3, avatar: gridAvatar('BE', '#10b981'), name: 'Backend', progress: 68, rating: 4, price: 3600, parentId: 1, status: 'active' },
                            { id: 4, avatar: gridAvatar('DK', '#8b5cf6'), name: 'Design Kit', progress: 45, rating: 4, price: 0, parentId: undefined, status: 'pending' },
                            { id: 5, avatar: gridAvatar('UI', '#f59e0b'), name: 'UI Library', progress: 60, rating: 4, price: 1800, parentId: 4, status: 'active' },
                            { id: 6, avatar: gridAvatar('IC', '#ef4444'), name: 'Icon Set', progress: 20, rating: 3, price: 600, parentId: 4, status: 'inactive' }
                        ];
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'avatar', header: '', type: 'avatar', width: 44, align: 'center', sortable: false, filterable: false },
                                    { key: 'name', header: 'Team', treeview: true, width: 260 },
                                    { key: 'progress', header: 'Progress', type: 'progress', align: 'center', width: 150 },
                                    { key: 'rating', header: 'Rating', type: 'rating', align: 'center', width: 130 },
                                    { key: 'price', header: 'Budget', type: 'number', align: 'right', width: 110, formatter: value => `$${value.toLocaleString('en-US')}` },
                                    { key: 'status', header: 'Status', type: 'badge', align: 'center', width: 110, badges: { active: 'success', pending: 'warning', inactive: 'muted' } }
                                ],
                                rows: treeRows,
                                rowKey: 'id',
                                allowTree: true,
                                isFooter: false,
                                isPaginational: false
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'dashboard · rich product rows',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxGridView({
                                columns: [
                                    { key: 'image', header: 'Preview', type: 'image', width: 82, align: 'center', sortable: false, filterable: false },
                                    { key: 'avatar', header: 'Owner', type: 'avatar', width: 58, align: 'center', sortable: false, filterable: false },
                                    { key: 'name', header: 'Product', group: 'Catalog', fill: true, sortable: true, filterable: true },
                                    { key: 'category', header: 'Category', group: 'Catalog', width: 130, sortable: true, filterable: true, type: 'badge', badges: { 'UI Kit': 'info', Data: 'success', Localization: 'warning', Input: 'primary', Layout: 'secondary', Theme: 'muted', Forms: 'danger', Assets: 'info' } },
                                    { key: 'price', header: 'Price', group: 'Commerce', type: 'number', align: 'right', width: 100, sortable: true, formatter: value => `$${Number(value).toFixed(2)}`, footer: rows => `Avg $${Math.round(rows.reduce((sum, row) => sum + row.price, 0) / Math.max(rows.length, 1))}` },
                                    { key: 'discount', header: 'Off', group: 'Commerce', type: 'progress', max: 50, width: 110, align: 'center', sortable: true },
                                    { key: 'rating', header: 'Rating', group: 'Quality', type: 'rating', max: 5, width: 125, align: 'center', sortable: true },
                                    { key: 'progress', header: 'Adoption', group: 'Quality', type: 'progress', width: 130, align: 'center', sortable: true },
                                    { key: 'sales', header: 'Sales', group: 'Commerce', type: 'number', width: 90, align: 'right', sortable: true, formatter: value => Number(value).toLocaleString('en-US') },
                                    { key: 'stock', header: 'Stock', group: 'Commerce', type: 'boolean', width: 75, align: 'center' },
                                    { key: 'status', header: 'Status', group: 'Commerce', type: 'badge', width: 110, align: 'center', badges: { active: 'success', pending: 'warning', inactive: 'muted' } },
                                    { key: 'updated', header: 'Updated', group: 'Catalog', type: 'date', width: 120, align: 'center', sortable: true },
                                    { key: 'owner', header: 'Owner name', group: 'Catalog', type: 'link', width: 150, href: row => `mailto:${String(row.owner).toLowerCase().replace(/ /g, '.')}@devinux.io` }
                                ],
                                rows: gridProductRows,
                                rowKey: 'id',
                                pageSize: 5,
                                pageSizeOptions: [5, 10, 20],
                                showCheckbox: true,
                                showRowNumbers: true,
                                isMultiSelect: true,
                                isColumnGrouping: true,
                                isSortable: true,
                                isFilterable: true,
                                isPaginational: true,
                                isFooter: true,
                                isColumnReordering: true,
                                onRowClick: row => console.log('product row', row.name),
                                onRowSelect: (row, selected) => console.log('product selected', row.name, selected),
                                onSort: (key, direction) => console.log('product sort', key, direction)
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// DockManager
function dockPage(title, icon, body) {
    const element = document.createElement('div');
    element.style.padding = '1.1rem 1.3rem';
    element.style.color = 'var(--color-muted)';
    element.style.fontSize = 'var(--font-size-sm)';
    element.textContent = body;
    return new devinuxPage({ title, icon, content: element, width: '100%', height: '100%' });
}
const dockViewDemo = {
    id: 'dockmanager',
    name: 'DockManager',
    category: 'Layout',
    icon: 'fa-grip',
    description: 'Dockable tool windows on every edge, a tabbed document workspace, splitter resizing, drag & drop docking, floating windows and layout persistence - every panel is a Page.',
    code: [
        "import { devinuxDockManager } from './controls/devinuxDockManager.js';",
        "import { devinuxPage } from './controls/devinuxPage.js';",
        '',
        "const explorer = new devinuxPage({ title: 'Explorer', icon: 'folder', content: 'Files' });",
        "const readme = new devinuxPage({ title: 'README.md', icon: 'file-code', content: 'Docs' });",
        '',
        'const dock = new devinuxDockManager({',
        "  height: '30rem',",
        '  panels: [',
        "    { id: 'explorer', page: explorer, position: 'left' },",
        "    { id: 'readme', page: readme, kind: 'document' }",
        '  ]',
        '});',
        '',
        'document.body.appendChild(dock.render().get(0)!);',
        '',
        "dock.saveLayout();       // persist the arrangement",
        'dock.restoreLayout(layout);',
        'dock.resetLayout();      // back to the home positions'
    ].join('\n'),
    groups: [
        {
            title: 'Docking',
            examples: [
                {
                    label: 'tool panels + documents',
                    mount: stage => {
                        const explorer = dockPage('Explorer', 'folder', 'Solution Explorer - folders, files and symbols.');
                        const toolbox = dockPage('Toolbox', 'palette', 'Drag tools onto the design surface.');
                        const output = dockPage('Output', 'terminal', 'Build -> succeeded.');
                        const readme = dockPage('README.md', 'file-code', 'Drag the tabs, split this document or float a panel to explore the dock.');
                        const settings = dockPage('Settings', 'gear', 'Linker, build events and general project settings.');
                        const dock = new devinuxDockManager({
                            height: '30rem',
                            panels: [
                                { id: 'explorer', page: explorer, position: 'left' },
                                { id: 'toolbox', page: toolbox, position: 'right' },
                                { id: 'output', page: output, position: 'bottom' },
                                { id: 'readme', page: readme, kind: 'document' },
                                { id: 'settings', page: settings, kind: 'document' }
                            ]
                        });
                        registerCleanup(() => dock.destroy());
                        stack(stage, [dock.render()]);
                    }
                },
                {
                    label: 'RTL · floating',
                    mount: stage => {
                        const files = dockPage('فایلها', 'folder', 'پوشهها و پروندههای پروژه.');
                        const logs = dockPage('گزارشها', 'terminal', 'گزارش ساخت نسخه، بدون خطا.');
                        const report = dockPage('گزارش.docx', 'file-word', 'سند اصلی - قابلیت شناور و پین شدن پنلها را امتحان کنید.');
                        const dock = new devinuxDockManager({
                            rtl: true,
                            height: '30rem',
                            panels: [
                                { id: 'files', page: files, position: 'right' },
                                { id: 'logs', page: logs, position: 'bottom' },
                                { id: 'report', page: report, kind: 'document' }
                            ]
                        });
                        registerCleanup(() => dock.destroy());
                        stack(stage, [dock.render()]);
                    }
                }
            ]
        },
        {
            title: 'Layout',
            examples: [
                {
                    label: 'save · restore · reset',
                    mount: stage => {
                        const panels = [
                            { id: 'explorer', page: dockPage('Explorer', 'folder', 'Persist this arrangement with the buttons below.'), position: 'left' },
                            { id: 'properties', page: dockPage('Properties', 'sliders', 'Move me to another edge and save.'), position: 'right' }
                        ];
                        const doc = dockPage('notes.txt', 'file-lines', 'A persisted document tab.');
                        const dock = new devinuxDockManager({
                            height: '26rem',
                            panels: [
                                ...panels,
                                { id: 'notes', page: doc, kind: 'document' }
                            ]
                        });
                        registerCleanup(() => dock.destroy());
                        let saved = '';
                        const saveButton = new devinuxButton({
                            label: 'Save layout', size: 'sm', variant: 'primary', icon: 'floppy-disk',
                            onClick: () => {
                                saved = dock.saveLayout();
                            }
                        });
                        const restoreButton = new devinuxButton({
                            label: 'Restore', size: 'sm', variant: 'outline', icon: 'rotate-left',
                            onClick: () => {
                                if (saved)
                                    dock.restoreLayout(saved);
                            }
                        });
                        const resetButton = new devinuxButton({
                            label: 'Reset', size: 'sm', variant: 'ghost', icon: 'arrows-rotate',
                            onClick: () => dock.resetLayout()
                        });
                        stack(stage, [dock.render()]);
                        stack(stage, [saveButton.render(), restoreButton.render(), resetButton.render()], 'row');
                    }
                }
            ]
        }
    ]
};
// DatePicker
const datePickerDemo = {
    id: 'datepicker',
    name: 'DatePicker',
    category: 'Input',
    icon: 'fa-calendar-days',
    description: 'Calendar picker with full Persian (Solar Hijri) support - month/year navigation, today and clear actions, min/max ranges and a Gregorian mode.',
    code: [
        "import { devinuxDatePicker } from './controls/devinuxDatePicker.js';",
        '',
        'const date = devinuxDatePicker.persian({',
        "  value: '1403/02/31',",
        '  showToday: true,',
        '  onSelect: (value, text) => console.log(text)',
        '});',
        '',
        'document.body.appendChild(date.render().get(0)!);',
        '',
        "date.getJalali(); // { jy: 1403, jm: 2, jd: 31 }",
        "date.setJalali(1403, 2, 15);"
    ].join('\n'),
    groups: [
        {
            title: 'Calendars',
            examples: [
                {
                    label: 'Persian · پیش‌فرض',
                    mount: stage => {
                        stack(stage, [
                            devinuxDatePicker.persian({
                                value: new Date(),
                                placeholder: 'انتخاب تاریخ شمسی',
                                showToday: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'Gregorian mode',
                    mount: stage => {
                        stack(stage, [
                            devinuxDatePicker.gregorian({
                                value: new Date(),
                                placeholder: 'Select a date',
                                showToday: true,
                                closeOnSelect: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'with time · ساعت',
                    mount: stage => {
                        stack(stage, [
                            devinuxDatePicker.persian({
                                value: new Date(),
                                showTime: true,
                                placeholder: 'تاریخ و زمان',
                                showToday: true
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Behaviour',
            examples: [
                {
                    label: 'min / max range',
                    mount: stage => {
                        const min = new Date();
                        min.setDate(min.getDate() - 15);
                        const max = new Date();
                        max.setDate(max.getDate() + 15);
                        stack(stage, [
                            new devinuxDatePicker({
                                value: new Date(),
                                min,
                                max,
                                clearable: true,
                                showToday: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'onSelect · format',
                    mount: stage => {
                        const wrapper = stack(stage, []);
                        const output = create('code', 'demo-output', '');
                        wrapper.appendChild(output);
                        const picker = new devinuxDatePicker({
                            calendar: 'persian',
                            value: new Date(),
                            clearable: true,
                            onSelect: (value, text) => {
                                output.textContent = value ? text : '—';
                            },
                            onChange: (value, text) => {
                                if (value)
                                    output.textContent = text;
                            }
                        });
                        wrapper.appendChild(picker.render().get(0));
                    }
                }
            ]
        },
        {
            title: 'Range & limits',
            examples: [
                {
                    label: 'range · انتخاب بازه',
                    mount: stage => {
                        const start = new Date();
                        start.setDate(start.getDate() - 3);
                        const end = new Date();
                        end.setDate(end.getDate() + 4);
                        const wrapper = stack(stage, []);
                        const output = create('code', 'demo-output', '');
                        wrapper.appendChild(output);
                        const picker = new devinuxDatePicker({
                            range: true,
                            value: { start, end },
                            onRangeChange: () => {
                                output.textContent = picker.getValueText() || '—';
                            }
                        });
                        wrapper.appendChild(picker.render().get(0));
                    }
                },
                {
                    label: 'minDate · maxDate',
                    mount: stage => {
                        const min = new Date();
                        min.setDate(min.getDate() - 30);
                        const max = new Date();
                        max.setDate(max.getDate() + 30);
                        stack(stage, [
                            new devinuxDatePicker({
                                value: new Date(),
                                minDate: min,
                                maxDate: max,
                                showToday: true
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'range + time',
                    mount: stage => {
                        const start = new Date();
                        start.setDate(start.getDate() - 2);
                        start.setHours(9, 0, 0, 0);
                        const end = new Date();
                        end.setDate(end.getDate() + 2);
                        end.setHours(18, 30, 0, 0);
                        stack(stage, [
                            new devinuxDatePicker({
                                range: true,
                                showTime: true,
                                value: { start, end },
                                showToday: true
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
const fileBrowserDemo = {
    id: 'filebrowser',
    name: 'FileBrowser',
    category: 'Data',
    icon: 'fa-folder-tree',
    description: 'Windows-Explorer-style file browser - AJAX lazy loading, drag & drop uploads with progress, multi-select, move/copy, create and a picker mode with custom file-type icons.',
    code: `import { devinuxFileBrowser } from './controls/devinuxFileBrowser.js';

const browser = new devinuxFileBrowser({
  height: '26rem',
  showTree: true,
  allowDropUpload: true,
  fileTypes: [
    { extensions: ['jpg', 'png'], icon: 'file-image', color: '#0ca678', label: 'Image' }
  ],
  onOpen: file => console.log(file.name)
});

document.body.appendChild(browser.render().get(0)!);`,
    groups: [
        {
            title: 'Explorer',
            examples: [
                {
                    label: 'full explorer',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxFileBrowser({
                                height: '24rem',
                                items: [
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
                                    { id: 'site', name: 'index.html', folder: false, parentId: null, size: 4096, modified: Date.now() },
                                    { id: 'photo', name: 'photo.jpg', folder: false, parentId: null, size: 2048000, modified: Date.now() }
                                ]
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'AJAX lazy load',
                    wide: true,
                    mount: stage => {
                        const provider = {
                            list: async (context) => {
                                await new Promise(resolve => setTimeout(resolve, 400));
                                if (!context.parentId) {
                                    return [
                                        { id: 'srv-projects', name: 'projects', folder: true, parentId: null, lazy: true },
                                        { id: 'srv-archive', name: 'archive', folder: true, parentId: null, lazy: true }
                                    ];
                                }
                                return [
                                    { id: context.parentId + '-f1', name: 'readme.md', folder: false, parentId: context.parentId, size: 1200 },
                                    { id: context.parentId + '-f2', name: 'main.ts', folder: false, parentId: context.parentId, size: 8400 },
                                    { id: context.parentId + '-sub', name: 'assets', folder: true, parentId: context.parentId, lazy: true }
                                ];
                            }
                        };
                        stack(stage, [
                            new devinuxFileBrowser({ height: '22rem', provider, debug: true }).render()
                        ]);
                    }
                },
                {
                    label: 'picker mode',
                    wide: true,
                    mount: stage => {
                        const wrapper = stack(stage, []);
                        const output = create('code', 'demo-output', 'No file chosen');
                        wrapper.appendChild(output);
                        const picker = new devinuxFileBrowser({
                            height: '18rem',
                            picker: true,
                            selection: 'multi',
                            accept: ['pdf', 'jpg', 'png'],
                            items: [
                                { id: 'f1', name: 'invoice.pdf', folder: false, parentId: null, size: 52000 },
                                { id: 'f2', name: 'photo.jpg', folder: false, parentId: null, size: 1500000 },
                                { id: 'f3', name: 'notes.txt', folder: false, parentId: null, size: 900 }
                            ],
                            fileTypes: [
                                { extensions: ['pdf'], icon: 'file-pdf', color: '#e03131', label: 'PDF' },
                                { extensions: ['jpg', 'png'], icon: 'file-image', color: '#0ca678', label: 'Image' }
                            ],
                            onPick: (result) => {
                                output.textContent = result.files.length
                                    ? 'Picked: ' + result.files.map((file) => file.name).join(', ')
                                    : 'Nothing picked';
                            }
                        });
                        wrapper.appendChild(picker.render().get(0));
                    }
                },
                {
                    label: 'list view · checkboxes',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxFileBrowser({
                                height: '18rem',
                                view: 'list',
                                showCheckboxes: true,
                                items: [
                                    { id: 'd1', name: 'Downloads', folder: true, parentId: null, hasChildren: true },
                                    { id: 'a1', name: 'setup.exe', folder: false, parentId: null, size: 52428800, modified: Date.now() },
                                    { id: 'a2', name: 'music.mp3', folder: false, parentId: null, size: 8388608, modified: Date.now() },
                                    { id: 'a3', name: 'clip.mp4', folder: false, parentId: null, size: 104857600, modified: Date.now() },
                                    { id: 'a4', name: 'backup.zip', folder: false, parentId: null, size: 262144000, modified: Date.now() }
                                ]
                            }).render()
                        ]);
                    }
                }
            ]
        }
    ]
};
// Registry
// Panel
function panelTiles(count, label) {
    return Array.from({ length: count }, (_, index) => {
        const hue = (index * 31) % 360;
        return `<div style="flex: 0 0 120px; height: 84px; border-radius: 10px; display: grid; place-items: center; font-weight: 600; color: #fff; background: hsl(${hue} 66% 52%);">${label(index)}</div>`;
    }).join('');
}
const panelDemo = {
    id: 'panel',
    name: 'Panel',
    category: 'Layout',
    icon: 'fa-window-maximize',
    description: 'Div-like container with a fully custom scrollbar - vertical, horizontal or both axes, auto-hide, smooth animation, inline or outline appearance and themeable colors.',
    code: `import { devinuxPanel } from './controls/devinuxPanel.js';

const panel = new devinuxPanel({
  height: 260,
  isVertical: true,
  isHorizontal: false,
  auto: true,           // show the bar only when content overflows
  autoHide: true,       // fade out when idle
  smooth: true,
  appearance: 'inline', // 'inline' reserves a gutter, 'outline' floats over content
  size: 10,
  thumbColor: '#007bff',
  content: '<div style="padding: 1rem;">Scrollable content</div>'
});

document.body.appendChild(panel.render().get(0)!);

panel.scrollToBottom();
panel.setAppearance('outline');
const info = panel.getScrollInfo();

// Upgrade existing markup in place (id, class, selector or element)
const upgraded = devinuxPanel.from('#sidebar', { height: 260 });`,
    groups: [
        {
            title: 'Scrollbars',
            examples: [
                {
                    label: 'vertical · auto-hide',
                    wide: true,
                    mount: stage => {
                        const lines = Array.from({ length: 20 }, (_, index) => `<p style="margin: 0 0 0.55rem;">Row ${index + 1} — the inline scrollbar fades out after scrolling stops.</p>`).join('');
                        stack(stage, [
                            new devinuxPanel({
                                height: '13rem',
                                isVertical: true,
                                isHorizontal: false,
                                appearance: 'inline',
                                autoHide: true,
                                content: `<div style="padding: 0.85rem 1rem;">${lines}</div>`
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'horizontal · outline',
                    wide: true,
                    mount: stage => {
                        const tiles = panelTiles(14, index => `Card ${index + 1}`);
                        stack(stage, [
                            new devinuxPanel({
                                isVertical: false,
                                isHorizontal: true,
                                appearance: 'outline',
                                autoHide: false,
                                gap: 4,
                                content: `<div style="display: flex; gap: 0.65rem; padding: 0.85rem; width: max-content;">${tiles}</div>`
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'both axes · custom colors',
                    wide: true,
                    mount: stage => {
                        const cells = Array.from({ length: 30 }, (_, index) => `<div style="min-height: 82px; padding: 0.75rem; border-radius: 10px; background: color-mix(in srgb, #7c3aed 10%, var(--color-white)); border: 1px solid var(--color-border);">Cell ${index + 1}</div>`).join('');
                        stack(stage, [
                            new devinuxPanel({
                                height: '12rem',
                                isVertical: true,
                                isHorizontal: true,
                                appearance: 'inline',
                                autoHide: true,
                                size: 12,
                                gap: 4,
                                thumbColor: '#7c3aed',
                                thumbHoverColor: '#5b21b6',
                                trackColor: 'rgba(124, 58, 237, 0.14)',
                                content: `<div style="width: 1700px; padding: 0.85rem; display: grid; grid-template-columns: repeat(10, 1fr); gap: 0.65rem;">${cells}</div>`
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'auto off · always visible',
                    wide: true,
                    mount: stage => {
                        stack(stage, [
                            new devinuxPanel({
                                height: '8rem',
                                auto: false,
                                autoHide: false,
                                appearance: 'outline',
                                size: 14,
                                content: `<div style="padding: 0.85rem 1rem;">
                  <p style="margin: 0 0 0.4rem;">\`auto: false\` keeps the bar visible even when the content fits.</p>
                  <p style="margin: 0; color: var(--color-muted);">The thumb fills the whole track.</p>
                </div>`
                            }).render()
                        ]);
                    }
                },
                {
                    label: 'RTL · outline',
                    wide: true,
                    mount: stage => {
                        const tiles = panelTiles(12, index => `آیتم ${index + 1}`);
                        stack(stage, [
                            new devinuxPanel({
                                rtl: true,
                                isVertical: false,
                                isHorizontal: true,
                                appearance: 'outline',
                                autoHide: false,
                                gap: 4,
                                content: `<div style="display: flex; gap: 0.65rem; padding: 0.85rem; width: max-content;">${tiles}</div>`
                            }).render()
                        ]);
                    }
                }
            ]
        },
        {
            title: 'Upgrade existing markup',
            examples: [
                {
                    label: 'from() · existing element',
                    wide: true,
                    mount: stage => {
                        const existing = document.createElement('div');
                        existing.id = 'panel-from-demo';
                        existing.className = 'panel-from-target';
                        existing.style.cssText = 'width: 240px; padding: 0.75rem; border: 1px dashed var(--color-border); border-radius: 10px;';
                        existing.innerHTML = Array.from({ length: 16 }, (_, index) => `<p style="margin: 0 0 0.5rem;">Existing line ${index + 1}</p>`).join('');
                        stage.appendChild(existing);
                        const panel = devinuxPanel.from(existing, {
                            height: '10rem',
                            appearance: 'outline',
                            autoHide: false,
                            thumbColor: '#007bff'
                        });
                        panel.scrollToTop();
                    }
                }
            ]
        }
    ]
};
// PropertyInfo
const propertyInfoDemo = {
    id: 'propertyinfo',
    name: 'PropertyInfo',
    category: 'Information',
    icon: 'fa-circle-info',
    description: 'Object property editor that auto-detects value types, groups nested objects in one resizable table and updates values through mapper/onChange.',
    code: `import { devinuxPropertyInfo } from './controls/devinuxPropertyInfo.js';

const property = new devinuxPropertyInfo({
  title: 'Application settings',
  object: {
    appName: 'Devinux Dashboard',
    port: 5500,
    debug: false,
    theme: 'dark',
    accentColor: '#0d6efd',
    layout: { rtl: true, density: 'compact' }
  },
  enums: {
    theme: ['light', 'dark', 'system'],
    'layout.density': ['compact', 'comfortable']
  },
  mapper: (path, value, object, defaultEditor) => defaultEditor,
  onChange: (path, value) => console.log(path, value)
});

document.body.appendChild(property.render().get(0)!);`,
    groups: [
        {
            title: 'Property editor',
            examples: [
                { label: 'nested groups · boolean, enum and native color editors', wide: true, mount: stage => stack(stage, [new devinuxPropertyInfo({
                            title: 'Application settings',
                            object: {
                                appName: 'Devinux Dashboard',
                                version: '1.19.0',
                                port: 5500,
                                maxUsers: 250,
                                debug: false,
                                accentColor: '#0d6efd',
                                theme: 'dark',
                                environment: 'production',
                                layout: {
                                    rtl: true,
                                    density: 'compact',
                                    sidebar: true,
                                    defaultPage: 'overview'
                                },
                                api: {
                                    baseUrl: 'https://api.devinux.io/v1',
                                    timeout: 30000,
                                    retries: 3,
                                    cache: true,
                                    headers: {
                                        accept: 'application/json',
                                        version: 'v1'
                                    }
                                },
                                notifications: {
                                    enabled: true,
                                    position: 'top-right',
                                    duration: 5000,
                                    sound: false
                                }
                            },
                            enums: {
                                theme: ['light', 'dark', 'system'],
                                environment: ['development', 'staging', 'production'],
                                'layout.density': ['compact', 'comfortable', 'spacious'],
                                'layout.defaultPage': ['overview', 'reports', 'settings'],
                                'api.headers.version': ['v1', 'v2'],
                                'notifications.position': ['top-left', 'top-right', 'bottom-left', 'bottom-right']
                            },
                            onChange: (path, value) => console.log('property changed', path, value)
                        }).render()]) }
            ]
        }
    ]
};
// ColorChooser
const colorChooserDemo = {
    id: 'colorchooser',
    name: 'ColorChooser',
    category: 'Input',
    icon: 'fa-palette',
    description: 'Color input with simple and full displays, native OS picker or a shared tabbed studio (palette, builder, history) and a viewport-aware dropdown.',
    code: `import { devinuxColorChooser } from './controls/devinuxColorChooser.js';

const color = new devinuxColorChooser({
  value: 'rgba(13, 110, 253, .82)',
  display: 'simple',
  nativePicker: true,
  onChange: (value, meta) => console.log(value, meta.hex, meta.alpha)
});

document.body.appendChild(color.render().get(0)!);`,
    groups: [
        {
            title: 'Display styles',
            examples: [
                { label: 'simple · circular point (native picker)', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'simple', value: '#0d6efd' }).render()]) },
                { label: 'full · background field (native picker)', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'full', value: 'rgba(220, 53, 69, .72)', style: { width: '100%' } }).render()]) },
                { label: 'simple · studio dropdown', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'simple', nativePicker: false, value: '#198754' }).render()]) }
            ]
        },
        {
            title: 'Configurations',
            examples: [
                { label: 'full · studio dropdown', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'full', nativePicker: false, value: 'rgba(102, 16, 242, .72)', style: { width: '100%' } }).render()]) },
                { label: 'simple · disabled', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'simple', value: '#6f42c1', disabled: true }).render()]) },
                { label: 'full · RTL studio', mount: stage => stack(stage, [new devinuxColorChooser({ display: 'full', nativePicker: false, value: 'rgba(13, 202, 240, .65)', rtl: true, style: { width: '100%' } }).render()]) }
            ]
        }
    ]
};
// DOM helper
const domHelperDemo = {
    id: 'dom-helper',
    name: 'DOM helper _d()',
    category: 'Base utility',
    icon: 'fa-code',
    description: 'jQuery-style DOM wrapper returned by _d(): traversal, manipulation, attributes, styles, dimensions and events without touching native prototypes.',
    code: `import { _d } from './base/devinux.js';

// Select by id, class, selector, element, d wrapper or HTML string
const box = _d('#content');

box.addClass('is-ready')
   .append('<span class="badge">New</span>')
   .find('.badge')
   .css({ padding: '2px 8px', borderRadius: '999px' });

// Insert next to an existing element
_d('<span class="hint">Saved</span>').insertAfter('#toolbar');

// Events, traversal and dimensions
_d('.card').first().find('img').addClass('loaded');
_d('#notice').on('click', '.close', event => {
  _d(event.currentTarget).closest('.card').remove();
});

// Components extend d: a rendered component is a wrapper over its root
const button = new devinuxButton({ label: 'Save' }).render();
button.addClass('is-ready').find('.devinux-button__label').css('fontWeight', 600);

const width = _d('#content').width();`,
    groups: [
        {
            title: 'Manipulation',
            examples: [
                {
                    label: 'append · insertAfter · css',
                    wide: true,
                    mount: stage => {
                        const host = create('div', '');
                        host.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;';
                        const anchor = create('span', '', 'anchor');
                        anchor.style.cssText = 'padding:0.35rem 0.65rem;border:1px dashed var(--color-border);border-radius:6px;';
                        host.appendChild(anchor);
                        _d(host).append('<span class="dom-chip">appended</span>');
                        _d('<span class="dom-chip">insertAfter</span>').insertAfter(anchor);
                        _d(host).find('.dom-chip').addClass('is-ready').css({
                            padding: '0.35rem 0.65rem',
                            borderRadius: '6px',
                            background: 'var(--color-primary-soft)',
                            color: 'var(--color-primary)'
                        });
                        stage.appendChild(host);
                    }
                }
            ]
        },
        {
            title: 'Traversal',
            examples: [
                {
                    label: 'children · filter · css',
                    wide: true,
                    mount: stage => {
                        const row = create('div', '');
                        row.style.cssText = 'display:flex;gap:0.5rem;flex-wrap:wrap;';
                        row.innerHTML = '<span class="dom-item">one</span><span class="dom-item">two</span><span class="dom-item">three</span>';
                        _d(row).children('.dom-item').filter(':nth-child(odd)').css({
                            padding: '0.35rem 0.65rem',
                            borderRadius: '999px',
                            background: 'var(--color-primary-soft)',
                            color: 'var(--color-primary)'
                        });
                        stage.appendChild(row);
                    }
                }
            ]
        },
        {
            title: 'Events',
            examples: [
                {
                    label: 'on · append',
                    wide: true,
                    mount: stage => {
                        const host = create('div', '');
                        host.style.cssText = 'display:flex;gap:0.75rem;align-items:center;';
                        const button = create('button', 'devinux-button devinux-button--primary devinux-button--md', 'Click me');
                        button.type = 'button';
                        const output = create('code', 'demo-output', 'clicks: 0');
                        let count = 0;
                        _d(button).on('click', () => {
                            count += 1;
                            output.textContent = `clicks: ${count}`;
                        });
                        _d(host).append(button, output);
                        stage.appendChild(host);
                    }
                }
            ]
        },
        {
            title: 'Components extend d',
            examples: [
                {
                    label: 'component · instanceof d',
                    wide: true,
                    mount: stage => {
                        const host = create('div', '');
                        host.style.cssText = 'display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap;';
                        const button = new devinuxButton({ label: 'Save', icon: 'check', variant: 'primary' });
                        button.render().appendTo(host);
                        // The component itself is a d wrapper over its rendered root
                        button.addClass('is-ready').find('.devinux-button__label').css('fontWeight', 600);
                        const chip = create('code', 'demo-output', `instanceof d: ${button instanceof d} · length: ${button.length} · get(0): ${button.get(0)?.tagName}`);
                        host.appendChild(chip);
                        stage.appendChild(host);
                    }
                }
            ]
        }
    ]
};
// Registry
const registry = [
    buttonDemo,
    textboxDemo,
    checkboxDemo,
    radioBoxDemo,
    checkboxListDemo,
    listBoxDemo,
    radioBoxListDemo,
    comboDemo,
    pageDemo,
    tabDemo,
    menuBarDemo,
    contextMenuDemo,
    notifyCenterDemo,
    sliderDemo,
    treeViewDemo,
    gridViewDemo,
    dockViewDemo,
    datePickerDemo,
    fileBrowserDemo,
    panelDemo,
    colorChooserDemo,
    propertyInfoDemo,
    domHelperDemo
];
// Explorer
const navElement = document.getElementById('componentNav');
const searchElement = document.getElementById('componentSearch');
const countElement = document.getElementById('componentCount');
const canvasElement = document.getElementById('previewCanvas');
let activeId = registry[0].id;
function totalExamples(entry) {
    return entry.groups.reduce((sum, group) => sum + group.examples.length, 0);
}
function findEntry(id) {
    return registry.find(entry => entry.id === id) || registry[0];
}
function renderNav() {
    if (!navElement)
        return;
    navElement.innerHTML = '';
    registry.forEach(entry => {
        const button = create('button', 'component-card');
        button.type = 'button';
        button.dataset.id = entry.id;
        button.dataset.search = `${entry.name} ${entry.category} ${entry.description}`.toLowerCase();
        button.setAttribute('aria-label', `Open ${entry.name} demo`);
        const icon = create('span', 'component-card__icon');
        icon.innerHTML = `<i class="fa ${entry.icon}" aria-hidden="true"></i>`;
        const body = create('span', 'component-card__body');
        const meta = create('span', 'component-card__meta');
        meta.append(create('span', 'component-card__category', entry.category), create('span', 'pill', `${totalExamples(entry)} examples`));
        body.append(meta, create('strong', 'component-card__name', entry.name), create('span', 'component-card__description', entry.description));
        const chevron = create('i', 'fa fa-arrow-up-right-from-square component-card__chevron');
        chevron.setAttribute('aria-hidden', 'true');
        button.append(icon, body, chevron);
        button.addEventListener('click', () => openEntry(entry));
        navElement.appendChild(button);
    });
}
function createPreviewPage(entry) {
    const canvas = create('div', 'modal-demo-canvas');
    entry.groups.forEach(group => {
        const section = create('section', 'demo-group');
        const head = create('div', 'demo-group__head');
        head.appendChild(create('h3', '', group.title));
        const grid = create('div', 'demo-group__grid');
        group.examples.forEach(example => {
            const card = create('div', example.wide ? 'demo-example demo-example--wide' : 'demo-example');
            const stage = create('div', 'demo-example__stage');
            const label = create('div', 'demo-example__label', example.label);
            example.mount(stage);
            stage
                .querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), select')
                .forEach(field => {
                if (!field.hasAttribute('aria-label')) {
                    field.setAttribute('aria-label', `${entry.name}: ${example.label}`);
                }
            });
            card.append(stage, label);
            grid.appendChild(card);
        });
        section.append(head, grid);
        canvas.appendChild(section);
    });
    return new devinuxPage({
        title: `${entry.name} · live preview`,
        icon: entry.icon.replace(/^fa-/, ''),
        content: canvas,
        width: 'min(1000px, 94vw)',
        height: 'auto',
        maxHeight: '90vh',
        footer: false,
        closeOnBackdrop: true,
        closeOnEscape: true,
        ariaLabel: `${entry.name} live preview`
    });
}
function openEntry(entry) {
    activeId = entry.id;
    const page = createPreviewPage(entry);
    page.modalTo();
    registerCleanup(() => page.destroy());
    if (window.location.hash !== `#${entry.id}`) {
        try {
            history.replaceState(null, '', `#${entry.id}`);
        }
        catch {
            window.location.hash = entry.id;
        }
    }
}
function syncNavState() {
    if (!navElement)
        return;
    navElement.querySelectorAll('.nav-item').forEach(button => {
        const isActive = button.dataset.id === activeId;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
}
function select(id, updateHash = true) {
    activeId = findEntry(id).id;
    openEntry(findEntry(id));
    if (updateHash && window.location.hash !== `#${activeId}`) {
        try {
            history.replaceState(null, '', `#${activeId}`);
        }
        catch {
            // file:// documents reject replaceState; the hash handler ignores this id
            window.location.hash = activeId;
        }
    }
}
function filterComponents(query) {
    if (!navElement)
        return;
    const term = query.trim().toLowerCase();
    let visible = 0;
    navElement.querySelectorAll('.component-card').forEach(button => {
        const haystack = button.dataset.search || '';
        const matches = !term || haystack.includes(term);
        button.hidden = !matches;
        if (matches)
            visible += 1;
    });
    if (countElement) {
        countElement.textContent = term ? `${visible}` : `${registry.length}`;
    }
    const empty = navElement.querySelector('.nav-empty');
    if (empty)
        empty.remove();
    if (visible === 0) {
        navElement.appendChild(create('p', 'nav-empty', 'No components match that search.'));
    }
}
function bindChrome() {
    searchElement?.addEventListener('input', () => filterComponents(searchElement.value));
    window.addEventListener('hashchange', () => {
        const id = window.location.hash.slice(1);
        if (id && id !== activeId && registry.some(entry => entry.id === id))
            openEntry(findEntry(id));
    });
}
function init() {
    const fromHash = window.location.hash.slice(1);
    activeId = fromHash && registry.some(entry => entry.id === fromHash) ? fromHash : registry[0].id;
    renderNav();
    if (countElement)
        countElement.textContent = String(registry.length);
    bindChrome();
    if (fromHash && registry.some(entry => entry.id === fromHash)) {
        openEntry(findEntry(fromHash));
    }
}
init();
//# sourceMappingURL=demo.js.map
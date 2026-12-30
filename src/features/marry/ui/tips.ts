import type { Buttons } from '@src/infrastructure/platform/buttonLayout';

const relationship = [
  ['我对象呢', '/我对象呢'],
  ['亲密排行', '/亲密排行'],
] as const;

export const marriageButtons: Buttons = [
  relationship,
  [
    ['娶群友', '/娶群友', 'input'],
    ['嫁群友', '/嫁群友', 'input'],
  ],
  [
    ['抢群友', '/抢群友', 'input'],
    ['强娶', '/强娶', 'input'],
    ['强嫁', '/强嫁', 'input'],
  ],
  [
    ['老婆亲亲', '/老婆亲亲', 'input'],
    ['闹离婚', '/闹离婚', 'input'],
  ],
];

export function favorButtons(role: string): Buttons {
  return [
    ...[['亲亲', '羞羞'], ['买买', '做饭'], ['打你']].map((row) =>
      row.map((action) => [role + action, '/' + role + action, 'input'] as const)
    ),
    relationship,
    [
      ['群友帮助', '/奶酪帮助 群友'],
      ['闹离婚', '/闹离婚', 'input'],
    ],
  ];
}

const builtInGroups = [
  { key: 'service', label: 'Dịch vụ social' },
  { key: 'card', label: 'Thẻ & mã số' },
  { key: 'custom', label: 'Tài khoản & key' },
  { key: 'topup', label: 'Nạp tiền nhanh' },
];

export const categoryGroupKey = (category) => category.storefrontAreaId
  ? `area:${category.storefrontAreaId}`
  : category.storeSection || 'service';

export function groupMarketplaceCategories(categories, areas) {
  const groups = [...builtInGroups, ...areas.map(area => ({ key: `area:${area.id}`, label: area.name, area }))];
  const byKey = new Map(groups.map(group => [group.key, { ...group, items: [] }]));
  for (const category of categories) byKey.get(categoryGroupKey(category))?.items.push(category);
  for (const group of byKey.values()) group.items.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return [...byKey.values()];
}

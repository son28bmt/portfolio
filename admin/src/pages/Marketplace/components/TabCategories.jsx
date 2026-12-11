import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../../../services/api';
import { groupMarketplaceCategories } from './marketplaceCategories';

const inputClass = 'min-h-11 w-full rounded-xl border border-white/10 bg-surface px-3 text-sm outline-none focus:border-primary';
const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-semibold hover:bg-white/10 disabled:opacity-50';
const primaryClass = `${buttonClass} border-transparent bg-primary text-white hover:bg-primary/80`;

export default function TabCategories({ setError, setNotice, refreshKey }) {
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [saving, setSaving] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const nameInput = useRef(null);

  async function loadCategories() {
    try {
      const [children, parents] = await Promise.all([api.get('/admin/categories'), api.get('/admin/storefront-areas')]);
      setCategories(children.data);
      setAreas(parents.data);
    } catch (error) {
      setError(error.response?.data?.message || 'Chưa tải được các khu và danh mục.');
    }
  }

  useEffect(() => { loadCategories(); }, [refreshKey]);

  const groups = useMemo(() => groupMarketplaceCategories(categories, areas), [categories, areas]);

  function startForm(kind, item, group) {
    setError('');
    setNotice('');
    setRemoving(null);
    setForm({ kind, id: item?.id, name: item?.name || '', group: group?.key, storeSection: item?.storeSection });
    requestAnimationFrame(() => nameInput.current?.focus());
  }

  async function save(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const isArea = form.kind === 'area';
    const group = groups.find(item => item.key === form.group);
    if (!isArea && !group) {
      setError('Hãy chọn một khu bán hàng còn tồn tại.');
      return;
    }
    setSaving(true);
    const resource = isArea ? '/admin/storefront-areas' : '/admin/categories';
    const payload = { name: form.name.trim() };
    if (!isArea) {
      payload.storefrontAreaId = group.area?.id ?? null;
      payload.storeSection = group.area ? form.storeSection || 'custom' : group.key;
    }

    try {
      const { data } = form.id ? await api.put(`${resource}/${form.id}`, payload) : await api.post(resource, payload);
      const groupKey = isArea ? `area:${data.id}` : group.key;
      setOpenGroups(previous => ({ ...previous, [groupKey]: true }));
      setNotice(isArea ? 'Đã lưu khu bán hàng.' : 'Đã lưu danh mục con.');
      setForm(null);
      await loadCategories();
    } catch (error) {
      setError(error.response?.data?.message || 'Chưa lưu được thay đổi.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const resource = removing.kind === 'area' ? '/admin/storefront-areas' : '/admin/categories';
      await api.delete(`${resource}/${removing.id}`);
      setNotice(removing.kind === 'area' ? 'Đã xóa khu bán hàng.' : 'Đã xóa danh mục con.');
      setRemoving(null);
      await loadCategories();
    } catch (error) {
      setError(error.response?.data?.message || 'Chưa xóa được mục đã chọn.');
    } finally {
      setSaving(false);
    }
  }

  const isAreaForm = form?.kind === 'area';
  const nameLabel = isAreaForm ? 'Tên khu bán hàng' : 'Tên danh mục con';

  return <section className="glass space-y-5 rounded-2xl p-4 sm:p-6" aria-labelledby="marketplace-areas-title">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="marketplace-areas-title" className="text-xl font-bold">Khu bán hàng</h2>
        <p className="mt-1 text-sm text-white/60">Mỗi khu xuất hiện trên cửa hàng. Thêm danh mục con trong từng khu để gán sản phẩm.</p>
      </div>
      <button type="button" className={primaryClass} disabled={saving} onClick={() => startForm('area')}>
        <Plus size={16} aria-hidden="true" /> Tạo khu bán hàng
      </button>
    </header>

    {form && <form onSubmit={save} className="space-y-3 rounded-xl border border-white/10 p-3 sm:p-4">
      <h3 className="font-semibold">{isAreaForm ? (form.id ? 'Sửa khu bán hàng' : 'Khu bán hàng mới') : (form.id ? 'Sửa danh mục con' : 'Danh mục con mới')}</h3>
      <div className={`grid gap-3 ${!isAreaForm ? 'sm:grid-cols-2' : ''}`}>
        <label className="grid gap-1 text-sm text-white/75">
          {nameLabel}
          <input ref={nameInput} required maxLength={isAreaForm ? 100 : 255} className={inputClass} value={form.name}
            onChange={event => setForm(previous => ({ ...previous, name: event.target.value }))} />
        </label>
        {!isAreaForm && <label className="grid gap-1 text-sm text-white/75">
          Khu cha
          <select className={inputClass} value={form.group} onChange={event => setForm(previous => ({ ...previous, group: event.target.value }))}>
            {groups.map(group => <option key={group.key} value={group.key}>{group.label}</option>)}
          </select>
        </label>}
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className={buttonClass} disabled={saving} onClick={() => setForm(null)}>Hủy</button>
        <button type="submit" className={primaryClass} disabled={saving}>
          {saving && <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />}
          {form.id ? 'Lưu thay đổi' : isAreaForm ? 'Thêm khu' : 'Thêm danh mục con'}
        </button>
      </div>
    </form>}

    {removing && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/30 p-3 text-sm" role="group" aria-label="Xác nhận xóa">
      <p>Xóa “{removing.name}”?</p>
      <div className="flex gap-2">
        <button type="button" className={buttonClass} disabled={saving} onClick={() => setRemoving(null)}>Hủy</button>
        <button type="button" className={`${buttonClass} text-red-300`} disabled={saving} onClick={remove}>Xác nhận xóa</button>
      </div>
    </div>}

    <div className="grid gap-3">
      {groups.map(group => {
        const open = Boolean(openGroups[group.key]);
        return <section key={group.key} className="min-w-0 rounded-xl border border-white/10 bg-white/5 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" aria-expanded={open} className="flex min-h-11 min-w-0 items-center gap-2 text-left"
              onClick={() => setOpenGroups(previous => ({ ...previous, [group.key]: !open }))}>
              <ChevronDown size={16} aria-hidden="true" className={`shrink-0 transition-transform ${open ? '' : '-rotate-90'}`} />
              <span className="break-words font-bold">{group.label}</span>
              <span className="shrink-0 text-xs text-white/55">{group.items.length} danh mục con</span>
            </button>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass} disabled={saving} onClick={() => startForm('category', null, group)}>
                <Plus size={15} aria-hidden="true" /> Danh mục con
              </button>
              {group.area && <>
                <button type="button" className={buttonClass} aria-label={`Sửa khu ${group.label}`} disabled={saving} onClick={() => startForm('area', group.area)}>
                  <Pencil size={15} aria-hidden="true" />
                </button>
                {group.items.length === 0 && <button type="button" className={`${buttonClass} text-red-300`} aria-label={`Xóa khu ${group.label}`} disabled={saving}
                  onClick={() => { setForm(null); setRemoving({ ...group.area, kind: 'area' }); }}>
                  <Trash2 size={15} aria-hidden="true" />
                </button>}
              </>}
            </div>
          </div>
          {open && <div className="mt-2 border-t border-white/10 pt-2">
            {group.items.length ? <ul className="divide-y divide-white/10">
              {group.items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 py-1.5 pl-1">
                <span className="min-w-0 break-words text-sm">{item.name}</span>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className={buttonClass} aria-label={`Sửa danh mục ${item.name}`} disabled={saving} onClick={() => startForm('category', item, group)}>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className={`${buttonClass} text-red-300`} aria-label={`Xóa danh mục ${item.name}`} disabled={saving}
                    onClick={() => { setForm(null); setRemoving({ ...item, kind: 'category' }); }}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>)}
            </ul> : <p className="py-3 text-sm text-white/55">Chưa có danh mục con.</p>}
          </div>}
        </section>;
      })}
    </div>
  </section>;
}

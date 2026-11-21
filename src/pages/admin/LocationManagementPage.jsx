import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import locationService from '../../services/locationService';
import { Building, Check, MapPin, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';

const LocationManagementPage = () => {
  const { addToast, refreshMetadata } = useApp();
  const [regions, setRegions] = useState([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [regionName, setRegionName] = useState('');
  const [townshipName, setTownshipName] = useState('');
  const [editingLocation, setEditingLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadLocations = useCallback(async () => {
    try {
      const records = await locationService.getAdminLocations();
      setError('');
      setRegions(records);
      setSelectedRegionId((current) => (
        records.some((region) => String(region.id) === current)
          ? current
          : String(records[0]?.id || '')
      ));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load regions and townships.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const handleAddRegion = async (event) => {
    event.preventDefault();
    if (!regionName.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await locationService.createRegion({ name: regionName.trim() });
      setRegionName('');
      setSelectedRegionId(String(response.data.id));
      addToast(response.message || 'Region added.', 'success');
      await refreshMetadata();
      await loadLocations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add this region.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTownship = async (event) => {
    event.preventDefault();
    if (!selectedRegionId || !townshipName.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await locationService.createTownship({
        state_region_id: Number(selectedRegionId),
        name: townshipName.trim(),
      });
      setTownshipName('');
      addToast(response.message || 'Township added.', 'success');
      await refreshMetadata();
      await loadLocations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add this township.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLocation = async (event) => {
    event.preventDefault();
    if (!editingLocation?.name.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = editingLocation.type === 'region'
        ? await locationService.updateRegion(editingLocation.id, { name: editingLocation.name.trim() })
        : await locationService.updateTownship(editingLocation.id, { name: editingLocation.name.trim() });
      setEditingLocation(null);
      addToast(response.message || 'Location updated.', 'success');
      await refreshMetadata();
      await loadLocations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this location.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRegion = async (region) => {
    if (saving || !window.confirm(`Delete ${region.name} and its townships?`)) return;
    setSaving(true);
    setError('');
    try {
      const response = await locationService.deleteRegion(region.id);
      if (editingLocation?.id === region.id) setEditingLocation(null);
      if (String(selectedRegionId) === String(region.id)) setSelectedRegionId('');
      addToast(response.message || 'Region deleted.', 'success');
      await refreshMetadata();
      await loadLocations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete this region.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTownship = async (township) => {
    if (saving || !window.confirm(`Delete ${township.name}?`)) return;
    setSaving(true);
    setError('');
    try {
      const response = await locationService.deleteTownship(township.id);
      if (editingLocation?.id === township.id) setEditingLocation(null);
      addToast(response.message || 'Township deleted.', 'success');
      await refreshMetadata();
      await loadLocations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete this township.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7 pb-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Geographic coverage
          </span>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">Regions &amp; townships</h1>
          <p className="mt-1 text-sm text-stone-500">Manage the locations used when creating and searching pet reports.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            loadLocations();
          }}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh locations
        </button>
      </header>

      {error && (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadLocations} className="font-bold underline underline-offset-2">Try again</button>
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleAddRegion} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-700"><MapPin className="h-4 w-4" /></span>
            <div>
              <h2 className="font-extrabold text-stone-900">Add a region or state</h2>
              <p className="text-xs text-stone-500">It will be available in report location fields.</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={regionName}
              onChange={(event) => setRegionName(event.target.value)}
              placeholder="e.g. Yangon Region"
              aria-label="New region name"
              maxLength={255}
              required
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100"
            />
            <button disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60">
              <Plus className="h-4 w-4" /> Add region
            </button>
          </div>
        </form>

        <form onSubmit={handleAddTownship} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-100 text-sky-700"><Building className="h-4 w-4" /></span>
            <div>
              <h2 className="font-extrabold text-stone-900">Add a township</h2>
              <p className="text-xs text-stone-500">Choose the state or region it belongs to.</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <select
              value={selectedRegionId}
              onChange={(event) => setSelectedRegionId(event.target.value)}
              required
              aria-label="Select region"
              className="min-h-11 min-w-0 rounded-xl border border-stone-300 bg-white px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100"
            >
              <option value="">Select a region</option>
              {regions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
            </select>
            <input
              value={townshipName}
              onChange={(event) => setTownshipName(event.target.value)}
              placeholder="Township name"
              aria-label="New township name"
              maxLength={255}
              required
              className="min-h-11 min-w-0 rounded-xl border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100"
            />
            <button disabled={saving || !regions.length} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-60">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </form>
      </section>

      <section aria-label="Saved location hierarchy" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-stone-900">Saved locations</h2>
          <span className="text-xs font-medium text-stone-500">{regions.length} {regions.length === 1 ? 'region' : 'regions'}</span>
        </div>
        {loading ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">Loading locations…</div>
        ) : regions.length ? regions.map((region) => (
          <article key={region.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <header className="flex items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/70 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2 font-extrabold text-stone-900">
                <MapPin className="h-4 w-4 shrink-0 text-amber-600" />
                {editingLocation?.type === 'region' && editingLocation.id === region.id ? (
                  <form onSubmit={handleUpdateLocation} className="flex min-w-0 items-center gap-1.5">
                    <input
                      autoFocus
                      value={editingLocation.name}
                      onChange={(event) => setEditingLocation((current) => ({ ...current, name: event.target.value }))}
                      aria-label={`Edit ${region.name}`}
                      maxLength={255}
                      required
                      className="min-h-9 min-w-0 rounded-lg border border-stone-300 bg-white px-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    />
                    <button type="submit" disabled={saving} aria-label="Save region name" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
                      <Check className="h-4 w-4" />
                    </button>
                    <button type="button" disabled={saving} onClick={() => setEditingLocation(null)} aria-label="Cancel region edit" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 disabled:opacity-50">
                      <X className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="truncate">{region.name}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-stone-500">{region.townships?.length || 0}</span>
                    <button
                      type="button"
                      onClick={() => setEditingLocation({ type: 'region', id: region.id, name: region.name })}
                      aria-label={`Edit ${region.name}`}
                      title="Edit region name"
                      disabled={saving}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
              {!(editingLocation?.type === 'region' && editingLocation.id === region.id) && (
                <button
                  type="button"
                  onClick={() => handleDeleteRegion(region)}
                  aria-label={`Delete ${region.name}`}
                  title="Regions with existing reports cannot be deleted"
                  disabled={saving}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </header>
            <div className="flex flex-wrap gap-2 p-4 sm:p-5">
              {region.townships?.length ? region.townships.map((township) => (
                editingLocation?.type === 'township' && editingLocation.id === township.id ? (
                  <form key={township.id} onSubmit={handleUpdateLocation} className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white p-1">
                    <input
                      autoFocus
                      value={editingLocation.name}
                      onChange={(event) => setEditingLocation((current) => ({ ...current, name: event.target.value }))}
                      aria-label={`Edit ${township.name}`}
                      maxLength={255}
                      required
                      className="min-h-8 min-w-0 rounded-lg px-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-100 sm:w-40"
                    />
                    <button type="submit" disabled={saving} aria-label="Save township name" className="grid h-7 w-7 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" disabled={saving} onClick={() => setEditingLocation(null)} aria-label="Cancel township edit" className="grid h-7 w-7 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 disabled:opacity-50">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <span key={township.id} className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white py-1 pl-3 pr-1 text-sm text-stone-700">
                    {township.name}
                    <button
                      type="button"
                      onClick={() => setEditingLocation({ type: 'township', id: township.id, name: township.name })}
                      aria-label={`Edit ${township.name}`}
                      title="Edit township name"
                      disabled={saving}
                      className="grid h-7 w-7 place-items-center rounded-lg text-stone-400 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTownship(township)}
                      aria-label={`Delete ${township.name}`}
                      title="Townships with existing reports cannot be deleted"
                      disabled={saving}
                      className="grid h-7 w-7 place-items-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )
              )) : <p className="text-sm text-stone-400">No townships added yet.</p>}
            </div>
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
            No location data found. Add a region to get started.
          </div>
        )}
      </section>
    </div>
  );
};

export default LocationManagementPage;

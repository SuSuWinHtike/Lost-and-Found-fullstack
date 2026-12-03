import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import PetCard from '../../components/user/PetCard';
import {
  Search,
  Filter,
  X,
  RotateCcw,
  Sparkles,
  MapPin,
  Calendar,
  Layers,
  ChevronDown,
  PawPrint,
  Clock,
  Gift,
  PlusCircle
} from 'lucide-react';

const PetReportsPage = () => {
  const {
    pets,
    refreshPets,
    setSelectedPetForModal,
    petTypes,
    breeds,
    colours,
    locations,
    favorites,
    petReportsLoading,
    petReportsError,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSavedReportsView = searchParams.get('saved') === '1';

  // Load latest real data from MySQL on mount
  useEffect(() => {
    refreshPets();
  }, [refreshPets]);

  // Quick Filter Chips State
  const [activeQuickChip, setActiveQuickChip] = useState(
    searchParams.get('saved') === '1'
      ? 'favorites'
      : ['lost', 'found'].includes(searchParams.get('status'))
        ? searchParams.get('status')
        : 'all'
  );

  useEffect(() => {
    if (searchParams.get('saved') === '1') {
      setActiveQuickChip('favorites');
    } else if (['lost', 'found'].includes(searchParams.get('status'))) {
      setActiveQuickChip(searchParams.get('status'));
    } else {
      setActiveQuickChip(current => current === 'favorites' ? 'all' : current);
    }
  }, [searchParams]);

  // Advanced Search & Filter State
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [selectedPetType, setSelectedPetType] = useState(searchParams.get('type') || '');
  const [selectedBreed, setSelectedBreed] = useState(searchParams.get('breed') || '');
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedRegion, setSelectedRegion] = useState(searchParams.get('region') || '');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedTownship, setSelectedTownship] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Filter townships based on selected region & city
  const availableCities = useMemo(() => {
    if (!selectedRegion || !Array.isArray(locations)) return [];
    const regionObj = locations.find(l => l && l.region === selectedRegion);
    return regionObj ? (regionObj.cities || []) : [];
  }, [selectedRegion, locations]);

  const availableTownships = useMemo(() => {
    if (!Array.isArray(availableCities)) return [];
    if (!selectedCity) {
      return availableCities.flatMap(c => c?.townships || []);
    }
    const cityObj = availableCities.find(c => c && c.cityName === selectedCity);
    return cityObj ? (cityObj.townships || []) : [];
  }, [selectedCity, availableCities]);

  // Breeds filtered by selected pet type
  const availableBreeds = useMemo(() => {
    if (!Array.isArray(breeds)) return [];
    if (!selectedPetType) return breeds;
    return breeds.filter(b => b && b.petType?.toLowerCase() === selectedPetType.toLowerCase());
  }, [selectedPetType, breeds]);

  const handleClearFilters = () => {
    setActiveQuickChip('all');
    setKeyword('');
    setSelectedPetType('');
    setSelectedBreed('');
    setSelectedColour('');
    setSelectedRegion('');
    setSelectedCity('');
    setSelectedTownship('');
    setSelectedDate('');
    setSortBy('newest');
    setSearchParams({});
  };

  const handleChipClick = (chipKey) => {
    const nextChip = activeQuickChip === chipKey ? 'all' : chipKey;
    setActiveQuickChip(nextChip);
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      if (nextChip === 'favorites') {
        nextParams.set('saved', '1');
      } else {
        nextParams.delete('saved');
      }
      if (nextChip === 'lost' || nextChip === 'found') {
        nextParams.set('status', nextChip);
      } else {
        nextParams.delete('status');
      }
      return nextParams;
    }, { replace: true });
  };

  // Master Filter Logic incorporating Quick Chips and Advanced Selectors
  const filteredPets = useMemo(() => {
    if (!Array.isArray(pets)) return [];
    return pets.filter(pet => {
      if (!pet) return false;

      // 1. Quick Filter Chips condition
      if (activeQuickChip === 'dogs' && pet.petType?.toLowerCase() !== 'dog') return false;
      if (activeQuickChip === 'cats' && pet.petType?.toLowerCase() !== 'cat') return false;
      if (activeQuickChip === 'lost' && pet.reportType !== 'lost') return false;
      if (activeQuickChip === 'found' && pet.reportType !== 'found') return false;
      if (activeQuickChip === 'yangon' && !pet.region?.toLowerCase().includes('yangon')) return false;
      if (activeQuickChip === 'mandalay' && !pet.region?.toLowerCase().includes('mandalay')) return false;
      if (activeQuickChip === 'reward' && !pet.reward) return false;
      if (activeQuickChip === 'favorites' && (!favorites || !favorites.includes(pet.id))) return false;

      // 2. Keyword search
      if (keyword.trim()) {
        const query = keyword.toLowerCase();
        const matchName = pet.petName?.toLowerCase().includes(query);
        const matchBreed = pet.breed?.toLowerCase().includes(query);
        const matchColour = (pet.colour || pet.color || '').toLowerCase().includes(query);
        const matchLocation = `${pet.township || ''} ${pet.city || ''} ${pet.region || ''} ${pet.exactLocation || ''}`.toLowerCase().includes(query);
        const matchDesc = pet.description?.toLowerCase().includes(query);

        if (!matchName && !matchBreed && !matchColour && !matchLocation && !matchDesc) {
          return false;
        }
      }

      // 3. Pet Type (Cat / Dog)
      if (selectedPetType && pet.petType?.toLowerCase() !== selectedPetType.toLowerCase()) {
        return false;
      }

      // 4. Breed
      if (selectedBreed) {
        const cleanSelected = selectedBreed.toLowerCase().trim();
        const petBreed = (pet.breed || '').toLowerCase().trim();
        if (cleanSelected !== petBreed && !petBreed.includes(cleanSelected) && !cleanSelected.includes(petBreed)) {
          return false;
        }
      }

      // 5. Colour
      if (selectedColour) {
        const cleanSelected = selectedColour.toLowerCase().trim();
        const petColor = `${pet.colour || ''} ${pet.color || ''} ${pet.secondaryColor || ''}`.toLowerCase().trim();
        const selectedKeywords = cleanSelected.split(/[\/\s,&]+/).filter(w => w.length > 2);
        const matchesKeyword = selectedKeywords.some(kw => petColor.includes(kw));
        if (!petColor.includes(cleanSelected) && !matchesKeyword) {
          return false;
        }
      }

      // 6. Region
      if (selectedRegion) {
        const cleanSelected = selectedRegion.toLowerCase().replace(' region', '').replace(' state', '');
        if (!pet.region?.toLowerCase().includes(cleanSelected)) return false;
      }

      // 7. City
      if (selectedCity && !pet.city?.toLowerCase().includes(selectedCity.toLowerCase())) {
        return false;
      }

      // 8. Township
      if (selectedTownship) {
        const cleanTownship = selectedTownship.toLowerCase().replace(' township', '');
        if (!pet.township?.toLowerCase().includes(cleanTownship)) return false;
      }

      // 9. Date
      if (selectedDate && pet.date !== selectedDate) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.date + ' ' + (b.time || '00:00')) - new Date(a.date + ' ' + (a.time || '00:00'));
      }
      if (sortBy === 'oldest') {
        return new Date(a.date + ' ' + (a.time || '00:00')) - new Date(b.date + ' ' + (b.time || '00:00'));
      }
      if (sortBy === 'name') {
        return (a.petName || '').localeCompare(b.petName || '');
      }
      return 0;
    });
  }, [
    pets,
    activeQuickChip,
    keyword,
    selectedPetType,
    selectedBreed,
    selectedColour,
    selectedRegion,
    selectedCity,
    selectedTownship,
    selectedDate,
    sortBy,
    favorites
  ]);

  // Counts for tabs
  const countAll = Array.isArray(pets) ? pets.filter(Boolean).length : 0;
  const countLost = Array.isArray(pets) ? pets.filter(p => p && p.reportType === 'lost').length : 0;
  const countFound = Array.isArray(pets) ? pets.filter(p => p && p.reportType === 'found').length : 0;

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider mb-2">
            <PawPrint className="w-3.5 h-3.5 text-amber-600" />
            {isSavedReportsView ? 'Saved Reports' : 'Central Directory'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
            {isSavedReportsView ? 'Saved Pet Reports' : 'Pet Reports'}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-xl">
            {isSavedReportsView
              ? 'Your saved pet reports, all in one place.'
              : 'Browse and filter all missing and discovered cats and dogs in one unified community board.'}
          </p>
          <Link
            to="/user/create-report"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600"
          >
            <PlusCircle className="h-4 w-4" />
            Report a Pet
          </Link>
        </div>

      </div>

      {isSavedReportsView && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-white px-5 py-4 shadow-sm">
          <p className="text-sm font-semibold text-stone-600">
            {filteredPets.length} saved pet {filteredPets.length === 1 ? 'report' : 'reports'}
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline"
          >
            Browse all reports
          </button>
        </div>
      )}

      {/* Modern Search & Quick Filter Chips Section */}
      {!isSavedReportsView && (
      <div className="bg-white rounded-[32px] p-6 sm:p-8 shadow-xl border border-amber-100/90 pet-card-shadow space-y-6">
        
        {/* Quick Filter Chips (One-click filters requested by user!) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick Filters
            </span>
            {activeQuickChip !== 'all' && (
              <button
                onClick={() => handleChipClick(activeQuickChip)}
                className="text-xs font-bold text-amber-600 hover:underline"
              >
                Clear quick filter
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
            {/* All */}
            <button
              onClick={() => handleChipClick('all')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'all'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <span>✨ All Reports ({countAll})</span>
            </button>

            {/* Dogs */}
            <button
              onClick={() => handleChipClick('dogs')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'dogs'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <span>🐶 Dogs Only</span>
            </button>

            {/* Cats */}
            <button
              onClick={() => handleChipClick('cats')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'cats'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <span>🐱 Cats Only</span>
            </button>

            {/* Lost Pets */}
            <button
              onClick={() => handleChipClick('lost')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'lost'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <span>Lost Pets ({countLost})</span>
            </button>

            {/* Found Pets */}
            <button
              onClick={() => handleChipClick('found')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'found'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <span>Found Pets ({countFound})</span>
            </button>

            {/* Yangon */}
            <button
              onClick={() => handleChipClick('yangon')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'yangon'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-600" />
              <span>Yangon Area</span>
            </button>

            {/* Mandalay */}
            <button
              onClick={() => handleChipClick('mandalay')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'mandalay'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-orange-600" />
              <span>Mandalay Area</span>
            </button>

            {/* Has Reward */}
            <button
              onClick={() => handleChipClick('reward')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${
                activeQuickChip === 'reward'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 scale-102'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              <Gift className="w-3.5 h-3.5 text-amber-600" />
              <span>Has Reward</span>
            </button>

          </div>
        </div>

        {/* Detailed Search Filters */}
        <div className="pt-4 border-t border-stone-100 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            
            {/* Keyword Search */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-stone-500 mb-1.5">
                Keyword / Pet Name
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. Milo, Golden, Kamayut..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-stone-200 text-xs font-bold text-stone-800 bg-stone-50/70 hover:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                />
                {keyword && (
                  <button
                    onClick={() => setKeyword('')}
                    className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Breed */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-stone-500 mb-1.5">
                Breed
              </label>
              <select
                value={selectedBreed}
                onChange={(e) => setSelectedBreed(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 text-xs font-bold text-stone-800 bg-stone-50/70 hover:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
              >
                <option value="">All Breeds</option>
                {availableBreeds.map(b => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>

            {/* State / Region */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-stone-500 mb-1.5">
                State / Region
              </label>
              <select
                value={selectedRegion}
                onChange={(e) => {
                  setSelectedRegion(e.target.value);
                  setSelectedCity('');
                  setSelectedTownship('');
                }}
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 text-xs font-bold text-stone-800 bg-stone-50/70 hover:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
              >
                <option value="">All Myanmar Regions</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.region}>{loc.region}</option>
                ))}
              </select>
            </div>

            {/* Township */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-stone-500 mb-1.5">
                Township
              </label>
              <select
                value={selectedTownship}
                onChange={(e) => setSelectedTownship(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 text-xs font-bold text-stone-800 bg-stone-50/70 hover:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
              >
                <option value="">All Townships</option>
                {availableTownships.map((t, idx) => (
                  <option key={idx} value={t}>{t}</option>
                ))}
              </select>
            </div>

          </div>

          {/* Bottom Action Bar */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-stone-500 font-semibold">
              Showing <span className="font-black text-stone-900">{filteredPets.length}</span> reports matching criteria
              {activeQuickChip !== 'all' && (
                <span className="ml-1.5 font-bold text-amber-700">
                  (Filter: {activeQuickChip})
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleClearFilters}
                className="px-5 py-2.5 rounded-full border border-stone-200 hover:bg-stone-50 text-stone-600 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-initial"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All
              </button>

              {/* Sort by */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2.5 rounded-full border border-stone-200 text-xs font-bold text-stone-800 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer flex-1 sm:flex-initial"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="name">Sort: Pet Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

      </div>
      )}

      {/* Pet Cards Grid */}
      {petReportsError && (
        <div role="alert" className="max-w-lg mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
          {petReportsError}
          <button
            onClick={() => refreshPets()}
            className="ml-2 font-bold underline"
          >
            Retry
          </button>
        </div>
      )}
      {petReportsLoading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-500">
          Loading pet reports...
        </div>
      ) : filteredPets.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredPets.map(pet => (
            <PetCard
              key={pet.id}
              pet={pet}
              onSelect={setSelectedPetForModal}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[32px] p-14 text-center border border-dashed border-amber-300 max-w-lg mx-auto space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black text-stone-900">
            {isSavedReportsView ? 'No saved reports yet' : 'No pet reports found'}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed font-medium">
            {isSavedReportsView
              ? 'Save pet reports from the directory and they will appear here.'
              : pets.length === 0
                ? 'No pet reports have been posted yet.'
                : 'Try adjusting your search keywords, clicking another quick filter chip, or clearing all filters.'}
          </p>
          {(pets.length === 0 || isSavedReportsView) && (
            <Link
              to={isSavedReportsView ? '/user/pet-reports' : '/user/create-report'}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-amber-600"
            >
              {isSavedReportsView
                ? 'Browse Pet Reports'
                : <><PlusCircle className="h-4 w-4" /> Create the First Report</>}
            </Link>
          )}
          {!isSavedReportsView && (
            <button
              onClick={handleClearFilters}
              className="px-6 py-3 rounded-full bg-amber-500 text-white font-black text-xs hover:bg-amber-600 transition shadow-md shadow-amber-500/20 cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}

    </div>
  );
};

export default PetReportsPage;

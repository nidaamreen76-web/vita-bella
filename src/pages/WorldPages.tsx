import React, { useState } from 'react';
import { Droplets, Flower2, Heart, Lock, Unlock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS, GARDEN_PLANTS, PET_ACCESSORIES, PET_SPECIES } from '../lib/constants';
import { inputCls, PageHeader, PrimaryButton, SafeImage, SecondaryButton } from '../components/ui';

function WorldTabs({ active }: { active: 'pet' | 'garden' }) {
  const { navigate } = useApp();
  return (
    <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--vb-surface-muted)]">
      {(
        [
          ['pet', 'Virtual Pet'],
          ['garden', 'Friendship Garden'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          onClick={() => navigate(id)}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            active === id ? 'bg-[var(--vb-surface)] text-[var(--vb-accent)] shadow-sm' : 'text-[var(--vb-muted)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function PetPage() {
  const { data, updatePet, toast } = useApp();
  const pet = data?.pet;
  const [nameInput, setNameInput] = useState(pet?.name || 'Luna');
  const [pulse, setPulse] = useState(false);

  if (!pet) return null;

  const react = () => {
    setPulse(true);
    window.setTimeout(() => setPulse(false), 300);
  };

  const feed = async () => {
    react();
    await updatePet({
      hunger: Math.min(100, pet.hunger + 15),
      happiness: Math.min(100, pet.happiness + 8),
      xp: pet.xp + 15,
    });
    toast(`${pet.name} enjoyed a sweet treat! (+15 XP)`, 'success');
  };

  const play = async () => {
    react();
    await updatePet({
      happiness: Math.min(100, pet.happiness + 14),
      energy: Math.max(20, pet.energy - 5),
      xp: pet.xp + 20,
    });
    toast(`You played with ${pet.name}! (+20 XP)`, 'success');
  };

  const rest = async () => {
    react();
    await updatePet({
      energy: Math.min(100, pet.energy + 25),
      happiness: Math.min(100, pet.happiness + 5),
      xp: pet.xp + 10,
    });
    toast(`${pet.name} took a cozy nap. (+10 XP)`, 'success');
  };

  const speciesMeta = PET_SPECIES.find((s) => s.id === pet.species) || PET_SPECIES[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Little World"
        subtitle="A cozy, zero-guilt companion who never punishes you for taking days off."
      />
      <WorldTabs active="pet" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 vb-card p-6 space-y-5">
          <div className="rounded-3xl overflow-hidden border border-[var(--vb-border)] aspect-square max-w-sm mx-auto">
            <div className={`w-full h-full transition-transform duration-200 ${pulse ? 'scale-105' : 'scale-100'}`}>
              <SafeImage src={ASSETS.pet} alt={pet.name} className="w-full h-full object-cover" fallbackLabel={speciesMeta.emoji} />
            </div>
          </div>

          <div className="text-center space-y-1">
            <h2 className="font-display text-2xl font-bold">{pet.name}</h2>
            <p className="text-xs text-[var(--vb-muted)]">
              {speciesMeta.label} · Level {pet.level} · {pet.xp} XP · Wearing {PET_ACCESSORIES.find((a) => a.id === pet.accessory)?.label || 'Mint Scarf'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              ['Happiness', pet.happiness, '#9275E8'],
              ['Energy', pet.energy, '#75C9A5'],
              ['Fullness', pet.hunger, '#FF8D9E'],
            ].map(([label, val, color]) => (
              <div key={String(label)} className="p-3 rounded-xl bg-[var(--vb-surface-muted)]">
                <p className="text-[11px] text-[var(--vb-muted)]">{label}</p>
                <p className="font-display text-lg font-bold tabular-nums mt-0.5">{val}%</p>
                <div className="h-1.5 rounded-full bg-black/5 dark:bg-white/10 mt-2 overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${val}%`, backgroundColor: String(color) }} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            <PrimaryButton onClick={feed}><Heart className="w-4 h-4" /><span>Feed</span></PrimaryButton>
            <SecondaryButton onClick={play}>Play</SecondaryButton>
            <SecondaryButton onClick={rest}>Cozy Nap</SecondaryButton>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="vb-card p-6 space-y-3">
            <h3 className="font-display font-bold">Rename companion</h3>
            <div className="flex gap-2">
              <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} className={inputCls} maxLength={40} />
              <PrimaryButton onClick={() => updatePet({ name: nameInput.trim() || 'Luna' })}>Save</PrimaryButton>
            </div>
          </div>

          <div className="vb-card p-6 space-y-3">
            <h3 className="font-display font-bold">Choose companion</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PET_SPECIES.map((s) => {
                const unlocked = pet.level >= s.unlockLevel;
                return (
                  <button
                    key={s.id}
                    disabled={!unlocked}
                    onClick={() => updatePet({ species: s.id })}
                    className={`p-3 rounded-xl text-left border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      pet.species === s.id ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)]' : 'border-[var(--vb-border)] bg-[var(--vb-surface-muted)]'
                    }`}
                  >
                    <p className="text-xl">{s.emoji}</p>
                    <p className="text-xs font-semibold mt-1">{s.label}</p>
                    <p className="text-[10px] text-[var(--vb-muted)]">{unlocked ? 'Unlocked' : `Level ${s.unlockLevel}`}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="vb-card p-6 space-y-3">
            <h3 className="font-display font-bold">Accessories</h3>
            <div className="flex flex-wrap gap-2">
              {PET_ACCESSORIES.map((acc) => {
                const unlocked = pet.xp >= acc.cost || pet.unlockedAccessories.includes(acc.id);
                return (
                  <button
                    key={acc.id}
                    disabled={!unlocked}
                    onClick={() => updatePet({ accessory: acc.id, unlockedAccessories: Array.from(new Set([...pet.unlockedAccessories, acc.id])) })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      pet.accessory === acc.id ? 'border-[var(--vb-accent)] bg-[var(--vb-accent-soft)] text-[var(--vb-accent)]' : 'border-[var(--vb-border)] bg-[var(--vb-surface-muted)]'
                    }`}
                  >
                    {acc.label} {!unlocked && `(${acc.cost} XP)`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GardenPage() {
  const { data, plantFlower, waterGardenPlant, toggleGardenShared } = useApp();
  const garden = data?.garden;
  const plants = data?.gardenPlants || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Friendship Garden"
        subtitle="Plant flowers together, water sprouts, and watch your shared corner bloom."
        action={
          <SecondaryButton onClick={toggleGardenShared}>
            {garden?.isShared ? <Unlock className="w-4 h-4 text-[var(--vb-mint)]" /> : <Lock className="w-4 h-4" />}
            <span>{garden?.isShared ? 'Shared with Friends' : 'Private Garden'}</span>
          </SecondaryButton>
        }
      />
      <WorldTabs active="garden" />

      <div className="rounded-3xl overflow-hidden border border-[var(--vb-border)] h-56 sm:h-72 relative">
        <SafeImage src={ASSETS.garden} alt="Sunlit terrace friendship garden" className="w-full h-full object-cover" fallbackLabel="Friendship Garden" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-6">
          <div className="text-white">
            <h2 className="font-display text-2xl font-bold">{garden?.ownerName || 'Your'}’s Garden</h2>
            <p className="text-xs text-white/85 tabular-nums mt-0.5">
              {plants.length} planted · {garden?.waterCount || 0} times watered
            </p>
          </div>
        </div>
      </div>

      <section className="vb-card p-6 space-y-4">
        <h3 className="font-display text-lg font-bold flex items-center gap-2">
          <Flower2 className="w-5 h-5 text-[var(--vb-accent)]" />
          <span>Plant a new seed</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {GARDEN_PLANTS.map((p) => (
            <button
              key={p.id}
              onClick={() => plantFlower(p.id)}
              className="p-3.5 rounded-xl bg-[var(--vb-surface-muted)] hover:bg-[var(--vb-accent-soft)] text-center transition-colors cursor-pointer"
            >
              <span className="text-2xl">{p.emoji}</span>
              <p className="text-xs font-semibold mt-1">{p.label}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {plants.map((plant) => {
          const meta = GARDEN_PLANTS.find((p) => p.id === plant.plantType) || GARDEN_PLANTS[0];
          const stageLabel = ['Sprout', 'Budding', 'Growing', 'Blooming', 'Radiant'][Math.min(4, Math.max(0, plant.stage - 1))];
          return (
            <div key={plant.id} className="vb-card p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[var(--vb-surface-muted)] flex items-center justify-center text-2xl shrink-0">
                  {meta.emoji}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm">{meta.label}</p>
                  <p className="text-xs text-[var(--vb-muted)] truncate">
                    {stageLabel} · By {plant.plantedByName}
                  </p>
                  <p className="text-[11px] text-[var(--vb-muted)] tabular-nums">
                    Watered {plant.wateredCount}x
                  </p>
                </div>
              </div>
              <SecondaryButton onClick={() => waterGardenPlant(plant.id)} className="min-h-[38px] px-3 text-xs">
                <Droplets className="w-3.5 h-3.5 text-[#5FA9D6]" />
                <span>Water</span>
              </SecondaryButton>
            </div>
          );
        })}
      </section>
    </div>
  );
}

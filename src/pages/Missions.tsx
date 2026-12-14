import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { format, parse } from 'date-fns';
import {
  Check,
  Gift,
  ImagePlus,
  Rocket,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { ImageCarousel } from '../components/ImageCarousel';
import { useApp } from '../context/AppContext';
import { toMonthKey } from '../lib/dates';
import { getRewardImages } from '../lib/rewards';
import type { Reward } from '../types';

const MAX_IMAGES = 8;

const emptyReward = (): Reward => ({
  title: '',
  description: '',
  images: [],
});

function monthLabel(monthKey: string): string {
  try {
    return format(parse(monthKey, 'yyyy-MM', new Date()), 'MMMM yyyy');
  } catch {
    return monthKey;
  }
}

export function Missions() {
  const { data, addMission, toggleMission, deleteMission, updateMissionReward } =
    useApp();
  const [text, setText] = useState('');
  const [reward, setReward] = useState<Reward>(emptyReward);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const monthKey = toMonthKey();
  const monthMissions = useMemo(
    () => data.missions.filter((m) => m.monthKey === monthKey),
    [data.missions, monthKey],
  );
  const pastMissions = useMemo(
    () => data.missions.filter((m) => m.monthKey !== monthKey),
    [data.missions, monthKey],
  );

  const slotsLeft = Math.max(0, 2 - monthMissions.length);
  const filledSlots = monthMissions.length;
  const slotPct = Math.round((filledSlots / 2) * 100);

  const readFiles = async (files: FileList | File[]) => {
    const remaining = MAX_IMAGES - reward.images.length;
    if (remaining <= 0) {
      setError(`You can add up to ${MAX_IMAGES} images.`);
      return;
    }

    const batch = Array.from(files).slice(0, remaining);
    const urls: string[] = [];

    for (const file of batch) {
      if (!file.type.startsWith('image/')) {
        setError('Please choose image files only.');
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        setError('Each image must be under 2MB.');
        continue;
      }
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      urls.push(url);
    }

    if (urls.length === 0) return;
    setReward((r) => ({
      ...r,
      images: [...r.images, ...urls].slice(0, MAX_IMAGES),
    }));
    setError('');
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) readFiles(e.target.files);
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setReward((r) => ({
      ...r,
      images: r.images.filter((_, i) => i !== index),
    }));
  };

  const addImagesToMission = async (
    missionId: string,
    current: Reward,
    files: FileList | null,
  ) => {
    if (!files?.length) return;
    const existing = getRewardImages(current);
    const remaining = MAX_IMAGES - existing.length;
    if (remaining <= 0) {
      setError(`You can add up to ${MAX_IMAGES} images.`);
      return;
    }

    const urls: string[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) continue;
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      urls.push(url);
    }
    if (!urls.length) return;

    updateMissionReward(missionId, {
      title: current.title,
      description: current.description,
      images: [...existing, ...urls].slice(0, MAX_IMAGES),
    });
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = addMission(text, reward);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText('');
    setReward(emptyReward());
    setCreating(false);
  };

  const closeComposer = () => {
    setCreating(false);
    setError('');
  };

  return (
    <div className="msn-page">
      <header className="msn-hero fade-up">
        <div className="msn-hero-glow" aria-hidden />
        <div className="msn-hero-content">
          <div className="msn-hero-copy">
            <span className="msn-kicker">
              <Rocket size={14} aria-hidden />
              {monthLabel(monthKey)}
            </span>
            <h1 className="msn-title">MISSION</h1>
            <p className="msn-lead">
              Two slots a month. One commitment. One reward worth chasing.
            </p>
          </div>

          <div className="msn-slot-card">
            <div className="msn-slot-top">
              <Trophy size={16} aria-hidden />
              <span>Monthly slots</span>
            </div>
            <div className="msn-slot-count">
              <strong>{filledSlots}</strong>
              <span>/ 2 used</span>
            </div>
            <div className="msn-slot-bar" aria-hidden>
              <span style={{ width: `${slotPct}%` }} />
            </div>
            <p className="msn-slot-note">
              {slotsLeft === 0
                ? 'Both missions locked in this month'
                : `${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} still open`}
            </p>
          </div>
        </div>
      </header>

      {monthMissions.length === 0 && slotsLeft > 0 && !creating && (
        <div className="msn-empty fade-up fade-up-delay-1">
          <Sparkles size={28} aria-hidden />
          <strong>No active missions yet</strong>
          <p>Tap Create Mission to write the commitment and set the reward.</p>
        </div>
      )}

      <div className="msn-active">
        {monthMissions.map((mission, index) => {
          const images = getRewardImages(mission.reward);
          return (
            <article
              key={mission.id}
              className={`msn-card fade-up ${mission.completed ? 'is-done' : ''}`}
              style={{ animationDelay: `${0.08 * (index + 1)}s` }}
            >
              <section className="msn-pane msn-pane-task">
                <div className="msn-pane-label">
                  <Target size={14} aria-hidden />
                  Mission task
                </div>
                <div className="msn-card-meta">
                  <span className="msn-pill">Mission {index + 1}</span>
                  {mission.completed && (
                    <span className="msn-pill success">
                      <Check size={12} strokeWidth={3} aria-hidden />
                      Completed
                    </span>
                  )}
                </div>
                <h2 className="msn-card-mission">{mission.text}</h2>
                <div className="msn-card-actions">
                  <button
                    type="button"
                    className={`msn-complete ${mission.completed ? 'on' : ''}`}
                    onClick={() => toggleMission(mission.id)}
                  >
                    <span className={`msn-check ${mission.completed ? 'on' : ''}`}>
                      {mission.completed && <Check size={14} strokeWidth={3} />}
                    </span>
                    {mission.completed ? 'Completed' : 'Mark complete'}
                  </button>
                  <button
                    type="button"
                    className="msn-remove"
                    onClick={() => deleteMission(mission.id)}
                  >
                    <Trash2 size={15} aria-hidden />
                    Remove
                  </button>
                </div>
              </section>

              <section className="msn-pane msn-pane-reward">
                <div className="msn-pane-label">
                  <Gift size={14} aria-hidden />
                  Reward
                </div>
                <div className="msn-reward-copy">
                  <h3 className="msn-reward-title">
                    {mission.reward.title || 'Untitled reward'}
                  </h3>
                  <p className="msn-reward-desc">
                    {mission.reward.description || 'No description added.'}
                  </p>
                </div>
                <div className="msn-card-media">
                  <ImageCarousel
                    images={images}
                    alt={mission.reward.title}
                    emptyLabel="Add reward photos"
                  />
                  {images.length > 0 && (
                    <div className="msn-card-media-badge">
                      <Gift size={14} aria-hidden />
                      {images.length > 1 ? `${images.length} photos` : 'Photo'}
                    </div>
                  )}
                </div>
                {images.length < MAX_IMAGES && (
                  <label className="msn-add-photos">
                    <ImagePlus size={15} aria-hidden />
                    Add photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        void addImagesToMission(
                          mission.id,
                          mission.reward,
                          e.target.files,
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </section>
            </article>
          );
        })}
      </div>

      {slotsLeft > 0 && !creating && (
        <button
          type="button"
          className="msn-create-cta fade-up fade-up-delay-2"
          onClick={() => setCreating(true)}
        >
          <span className="msn-create-icon" aria-hidden>
            <Rocket size={20} />
          </span>
          <span className="msn-create-title">Create Mission</span>
          <span className="msn-create-sub">
            {slotsLeft} slot{slotsLeft === 1 ? '' : 's'} left this month
          </span>
        </button>
      )}

      {slotsLeft > 0 && creating && (
        <form
          className="msn-launch fade-up fade-up-delay-2"
          onSubmit={handleSubmit}
        >
          <div className="msn-launch-head">
            <div>
              <h2>
                <Sparkles size={20} aria-hidden />
                Create Mission
              </h2>
              <p>Write the commitment, then define the reward that makes it worth it.</p>
            </div>
            <div className="msn-launch-head-actions">
              <span className="msn-pill accent">{slotsLeft} left this month</span>
              <button
                type="button"
                className="msn-launch-close"
                onClick={closeComposer}
                aria-label="Close create mission"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          <label className="msn-field msn-field-mission">
            <span>Your mission</span>
            <textarea
              placeholder="I will earn 30k BDT from new business…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
            />
          </label>

          <div className="msn-launch-reward">
            <div className="msn-launch-reward-copy">
              <label className="msn-field">
                <span>Reward title</span>
                <input
                  type="text"
                  placeholder="e.g. Tour to Sylhet"
                  value={reward.title}
                  onChange={(e) =>
                    setReward((r) => ({ ...r, title: e.target.value }))
                  }
                  required
                />
              </label>
              <label className="msn-field">
                <span>Why this reward</span>
                <textarea
                  className="msn-reward-textarea"
                  placeholder="Describe the reward — why it matters to you"
                  value={reward.description}
                  onChange={(e) =>
                    setReward((r) => ({ ...r, description: e.target.value }))
                  }
                />
              </label>
            </div>

            <div className="msn-launch-media">
              {reward.images.length > 0 && (
                <>
                  <div className="msn-preview">
                    <ImageCarousel
                      images={reward.images}
                      alt={reward.title || 'Reward'}
                    />
                  </div>
                  <div className="reward-thumb-row">
                    {reward.images.map((src, i) => (
                      <div key={i} className="reward-thumb">
                        <img src={src} alt={`Reward ${i + 1}`} />
                        <button
                          type="button"
                          className="reward-thumb-remove"
                          onClick={() => removeImage(i)}
                          aria-label="Remove image"
                        >
                          <X size={12} strokeWidth={3} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {reward.images.length < MAX_IMAGES && (
                <label className="msn-dropzone">
                  <ImagePlus size={26} strokeWidth={1.6} aria-hidden />
                  <strong>
                    {reward.images.length ? 'Add more photos' : 'Drop reward photos'}
                  </strong>
                  <span>PNG/JPG · up to {MAX_IMAGES} · auto-scroll every 3s</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onFile}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="msn-launch-foot">
            <div className="msn-launch-status">
              {error ? (
                <p className="msn-error">{error}</p>
              ) : (
                <p>
                  {reward.images.length
                    ? `${reward.images.length} photo${reward.images.length === 1 ? '' : 's'} ready`
                    : 'Photos optional — but they make the reward feel real'}
                </p>
              )}
            </div>
            <button type="submit" className="msn-submit">
              <Rocket size={18} aria-hidden />
              Launch Mission
            </button>
          </div>
        </form>
      )}

      {pastMissions.length > 0 && (
        <section className="msn-archive fade-up">
          <div className="msn-archive-head">
            <h2>Past missions</h2>
            <p>Earlier months — keep the fire going</p>
          </div>
          <div className="msn-archive-grid">
            {pastMissions.map((m) => {
              const images = getRewardImages(m.reward);
              return (
                <article key={m.id} className="msn-archive-card">
                  <div className="msn-archive-media">
                    {images.length > 0 ? (
                      <ImageCarousel
                        images={images}
                        alt={m.reward.title}
                        className="archive-carousel"
                        showNav={false}
                      />
                    ) : (
                      <div className="msn-archive-empty">No photo</div>
                    )}
                  </div>
                  <div className="msn-archive-body">
                    <span className="msn-archive-month">{monthLabel(m.monthKey)}</span>
                    <strong>{m.text}</strong>
                    <span className="msn-archive-reward">
                      {m.reward.title}
                      {m.completed ? ' · Done' : ''}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

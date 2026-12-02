import { useEffect, useState } from 'react';
import './App.css';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(
  /\/+$/,
  '',
);

const emptyForm = {
  crop: '',
  symptoms: '',
  location: '',
  ward: '',
  possibleCause: '',
};

function App() {
  const [form, setForm] = useState(emptyForm);
  const [wardFilter, setWardFilter] = useState('');
  const [reports, setReports] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState([]);
   const [photo, setPhoto] = useState(null);
    const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  async function loadReports(ward = '') {
    setLoading(true);
    setError('');
    

    try {
      const query = ward ? `?ward=${encodeURIComponent(ward)}` : '';
      const response = await fetch(`${API_BASE_URL}/crop-reports${query}`);

      if (!response.ok) {
        throw new Error('Could not load reports. Please try again.');
      }

      setReports(await response.json());
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
    loadAlerts();
  }, []);
  async function loadAlerts() {
    try {
      const response = await fetch(`${API_BASE_URL}/crop-reports/alerts`);

      if (!response.ok) {
        throw new Error('Could not load local signals.');
      }

      setAlerts(await response.json());
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    }
  }
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/crop-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Could not submit the report.',
        );
      }

      setMessage('Report submitted successfully.');
      setForm(emptyForm);
      await loadReports(wardFilter);
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    }
  }

  function handleFilter(event) {
    event.preventDefault();
    loadReports(wardFilter.trim());
  }

  async function handleDelete(report) {
    const confirmed = window.confirm(
      `Delete the ${report.crop} report from ${report.ward}? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError('');
    setMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/crop-reports/${report.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Could not delete the report.');
      }

      setMessage('Report deleted.');
      await loadReports(wardFilter);
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    }
  }
  function handlePhotoChange(event) {
    const selectedPhoto = event.target.files?.[0];

    if (!selectedPhoto) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(selectedPhoto.type)) {
      setError('Choose a JPEG, PNG, or WebP photo.');
      setPhoto(null);
      return;
    }

    if (selectedPhoto.size > 5 * 1024 * 1024) {
      setError('The photo must be 5 MB or smaller.');
      setPhoto(null);
      return;
    }

    setError('');
    setPhoto(selectedPhoto);
  }

  async function handleAnalyzePhoto() {
    if (!photo) {
      setError('Choose a plant photo first.');
      return;
    }

    setError('');
    setMessage('');
    setAnalyzingPhoto(true);

    try {
      const photoData = new FormData();
      photoData.append('photo', photo);

      const response = await fetch(`${API_BASE_URL}/crop-reports/analyze-photo`, {
        method: 'POST',
        body: photoData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Could not analyze the photo.');
      }

      const cropText = String(result.crop || '').toLowerCase();
      const supportedCrop = ['potato', 'maize', 'coffee'].find((crop) =>
        cropText.includes(crop),
      );

      setForm((current) => ({
        ...current,
        crop: supportedCrop || current.crop,
        symptoms: result.symptoms || current.symptoms,
        possibleCause: result.possibleCause || '',
      }));

      setMessage(
        'Photo suggestion ready. Review and edit it before submitting.',
      );
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    } finally {
      setAnalyzingPhoto(false);
    }
  }
  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Shamba Alert home">
          <span className="brand-mark">SA</span>
          <span>Shamba Alert</span>
        </a>
        <span className="topbar-note">Local crop health reports</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">EARLY WARNING FOR FARMERS</p>
          <h1>
            Spot a crop problem?
            <br />
            <span>Report it early.</span>
          </h1>
          <p className="hero-description">
            Share what you’re seeing in your field and check reports from
            farmers in your ward.
          </p>
          <div className="hero-tags">
            <span>Potato</span>
            <span>Maize</span>
            <span>Community reports</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="sun" />
          <div className="field field-back" />
          <div className="field field-front" />
          <div className="sprout sprout-one">✦</div>
          <div className="sprout sprout-two">✦</div>
          <div className="art-label">
            GROW
            <br />
            TOGETHER
          </div>
        </div>
      </section>

      <section className="content-grid">
        <section className="card form-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FIELD REPORT</p>
              <h2>Let AI take a first look</h2>
              <p className="form-intro">
                Take or upload a plant photo and get a possible issue suggestion.
                Review it or enter the details yourself.
              </p>
            </div>
            <span className="step-badge">01</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="photo-assist">
              <label htmlFor="plant-photo">
                Take or choose a plant photo
                <input
                  id="plant-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handlePhotoChange}
                />
              </label>

              {photo && <p className="field-hint">Selected: {photo.name}</p>}

              <button
                className="filter-button"
                type="button"
                onClick={handleAnalyzePhoto}
                disabled={!photo || analyzingPhoto}
              >
                {analyzingPhoto ? 'Checking photo…' : 'Suggest from photo'}
              </button>
            </div>
            <label>
              Crop
              <select
                name="crop"
                value={form.crop}
                onChange={handleChange}
                required
              >
                <option value="">Choose a crop</option>
                <option value="potato">Potato</option>
                <option value="maize">Maize</option>
                <option value="coffee">Coffee</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label>
              Symptoms
              <textarea
                name="symptoms"
                value={form.symptoms}
                onChange={handleChange}
                placeholder="Describe the signs on the plant"
                rows="4"
                maxLength={500}
                required
              />
              <p className="field-hint">
                For coffee, mention dark sunken spots on berries or dark
                blotches on flowers.
              </p>
            </label>
<label>
  Possible issue suggestion (review or edit)
  <textarea
    name="possibleCause"
    value={form.possibleCause}
    onChange={handleChange}
    placeholder="A photo suggestion will appear here; you can also type one"
    rows="2"
    maxLength={500}
  />
</label>
            <div className="form-row">
              <label>
                Town or area
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Nyeri"
                  maxLength={500}
                  required
                />
              </label>
              <label>
                Ward
                <input
                  name="ward"
                  value={form.ward}
                  onChange={handleChange}
                  placeholder="e.g. Kamakwa"
                  maxLength={500}
                  required
                />
              </label>
            </div>

            {message && <p className="notice success">{message}</p>}
            {error && <p className="notice error">{error}</p>}

            <button className="primary-button" type="submit">
              Send crop report <span aria-hidden="true">→</span>
            </button>
            <p className="form-footnote">
              Advice is preliminary. Contact an agricultural extension officer
              for confirmation.
            </p>
          </form>
        </section>

        <section className="card reports-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">COMMUNITY WATCH</p>
              <h2>Recent reports</h2>
            </div>
            <span className="report-count">{reports.length} reports</span>
          </div>

          <form className="filter-form" onSubmit={handleFilter}>
            <label htmlFor="ward-filter">Filter by ward</label>
            <div className="filter-controls">
              <input
                id="ward-filter"
                value={wardFilter}
                onChange={(event) => setWardFilter(event.target.value)}
                placeholder="Enter a ward"
              />
              <button className="primary-button" type="submit">
                Filter
              </button>
              <button
                className="clear-button"
                type="button"
                onClick={() => {
                  setWardFilter('');
                  loadReports('');
                }}
              >
                Clear
              </button>
            </div>
          </form>
          {alerts.length > 0 && (
            <section className="alert-panel" aria-live="polite">
              <div className="alert-heading">
                <span>EARLY WARNING</span>
                <strong>{alerts.length} local signals</strong>
              </div>

              {alerts.map((alert) => (
                <article
                  className="alert-item"
                  key={`${alert.crop}-${alert.ward}`}
                >
                  <strong>
                    {alert.crop} reports in {alert.ward}
                  </strong>
                  <p>{alert.count} reports in the last 7 days</p>
                  {alert.possibleCause && <p>{alert.possibleCause}</p>}
                </article>
              ))}

              <p className="alert-note">
                These are community signals, not confirmed outbreaks.
              </p>
            </section>
          )}
          {loading && <p className="empty-state">Loading reports…</p>}
          {!loading && reports.length === 0 && (
            <p className="empty-state">No reports found for this ward yet.</p>
          )}

          <div className="report-list">
            {reports.map((report) => (
              <article className="report-item" key={report.id}>
                <div className="report-topline">
                  <span className="crop-pill">{report.crop}</span>
                  <time>{new Date(report.createdAt).toLocaleDateString()}</time>
                </div>
                <p className="report-symptoms">{report.symptoms}</p>
                <p className="report-location">
                  {report.ward}, {report.location}
                </p>
                {report.possibleCause && (
                  <p className="advisory">
                    <strong>Possible cause:</strong> {report.possibleCause}
                  </p>
                )}
                <button
                  className="delete-button"
                  type="button"
                  onClick={() => handleDelete(report)}
                >
                  Delete report
                </button>
              </article>
            ))}
          </div>

          <p className="disclaimer">
            Reports are community observations, not confirmed diagnoses.
          </p>
        </section>
      </section>

      <footer className="footer">
        <span>Shamba Alert</span>
        <span>Supporting healthier harvests, together.</span>
      </footer>
    </main>
  );
}

export default App;

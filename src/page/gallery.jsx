import { useState } from 'react';
import { Link, SearchField } from '@heroui/react';
import { Choice } from './choice.jsx';
import { findWidgets, placeholderFor, previewUrl } from './embed.mjs';
import { PageLink, widgetPath } from './route.jsx';

const everything = 'All';

// All widgets of the collection. Search and categories appear once there is something to filter.
export function Gallery({ widgets, suggestUrl }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(everything);
  const categories = [...new Set(widgets.map((widget) => widget.category))].sort();
  const found = findWidgets(widgets, search, category === everything ? '' : category);

  return (
    <main>
      <div className="intro">
        <div>
          <h1>Widgets for your README</h1>
          <p>
            Pick one, make it match your profile and paste the code. Or start with a{' '}
            <PageLink href="/readme">whole README</PageLink>.
          </p>
        </div>
        <img src="/logo-dark.svg" alt="" width="232" height="219" />
      </div>
      <section className="gallery" aria-label="Widgets">
        {widgets.length > 6 && (
          <div className="gallery-tools">
            <SearchField
              aria-label="Search widgets"
              value={search}
              onChange={setSearch}
              className="gallery-search"
            >
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input placeholder={`Search ${widgets.length} widgets`} />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            {categories.length > 1 && (
              <Choice
                label="Category"
                className="gallery-categories"
                isDetached
                options={[everything, ...categories].map((name) => [name, name])}
                value={category}
                onChange={setCategory}
              />
            )}
          </div>
        )}
        {found.length === 0 && (
          <p className="gallery-empty" role="status">
            No widget matches “{search}”{category !== everything && ` in ${category}`}.
          </p>
        )}
        <ul className="gallery-grid">
          {found.map((widget) => (
            <li key={widget.id}>
              <PageLink href={widgetPath(widget.id)} className="tile">
                <span className="tile-picture">
                  <img
                    src={previewUrl(widget, placeholderFor(widget), { theme: 'catppuccin-latte' })}
                    alt=""
                    loading="lazy"
                  />
                </span>
                <span className="tile-text">
                  <strong>{widget.name}</strong>
                  <span>{widget.description}</span>
                </span>
              </PageLink>
            </li>
          ))}
          <li>
            <Link href={suggestUrl} className="tile tile-suggest">
              <strong>Missing one?</strong>
              <span>Suggest a widget or build it yourself.</span>
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}

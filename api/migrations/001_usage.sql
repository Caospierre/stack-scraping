CREATE TABLE IF NOT EXISTS news_usage (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requested_at timestamptz(3) NOT NULL,
  filter text NOT NULL CHECK (filter IN ('all', 'long', 'short'))
);

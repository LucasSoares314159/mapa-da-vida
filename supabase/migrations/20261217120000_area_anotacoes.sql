-- Anotações livres por área do Mapa da Vida.
-- Separadas de areas.observacao, que é imutável por mapa e obrigatória.
-- Aqui a pessoa registra reflexões ao longo do tempo, entre mapas.

CREATE TABLE area_anotacoes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  area       text NOT NULL,
  texto      text NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX area_anotacoes_user_area ON area_anotacoes(user_id, area);
CREATE INDEX area_anotacoes_user_criado ON area_anotacoes(user_id, criado_em DESC);

ALTER TABLE area_anotacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "usuario le proprias anotacoes"
  ON area_anotacoes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "usuario insere proprias anotacoes"
  ON area_anotacoes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "usuario deleta proprias anotacoes"
  ON area_anotacoes FOR DELETE
  USING (auth.uid() = user_id);

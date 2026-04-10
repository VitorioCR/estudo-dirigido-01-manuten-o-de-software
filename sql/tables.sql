-- Bug Tracker — Schema do Banco de Dados PostgreSQL
-- Corrigido: substituídas sequências inexistentes por SERIAL PRIMARY KEY (B4)
-- Corrigido: nome da tabela issue -> issues (B5)

DROP TABLE IF EXISTS issues CASCADE;
DROP TABLE IF EXISTS project CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    firstname character varying(255) NOT NULL,
    lastname character varying(255) NOT NULL,
    email character varying(255) UNIQUE NOT NULL
);

CREATE TABLE project (
    id SERIAL PRIMARY KEY,
    projectname character varying(255) NOT NULL
);

CREATE TABLE issues (
    id SERIAL PRIMARY KEY,
    description text NOT NULL,
    severity character varying(20) NOT NULL CHECK (severity IN ('Low', 'Medium', 'High')),
    status character varying(20) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
    project character varying(255),
    assignedto character varying(255),
    createdat TIMESTAMP DEFAULT NOW(),
    closedat TIMESTAMP,
    createdby integer REFERENCES users(id)
);

-- =====================================================================
-- Brandgo · Clientes (reemplaza al CRM)
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede volver a correr sin problema.
--
-- Agrega a la tabla de clientes de Finanzas los datos de contacto, la etapa y el seguimiento.
-- El acceso no cambia: solo las cuentas de la tabla `miembros` pueden ver o editar clientes.
-- =====================================================================

alter table public.clientes add column if not exists contacto    text check (length(contacto) <= 120);
alter table public.clientes add column if not exists telefono    text check (length(telefono) <= 40);
alter table public.clientes add column if not exists correo      text check (length(correo) <= 160);
alter table public.clientes add column if not exists ciudad      text check (length(ciudad) <= 80);
alter table public.clientes add column if not exists instagram   text check (length(instagram) <= 80);
alter table public.clientes add column if not exists etapa       text not null default 'activo'
  check (etapa in ('prospecto', 'activo', 'pausado', 'perdido'));
-- Notas de seguimiento: [{ "id": "...", "fecha": "2026-12-05", "texto": "...", "autor": "correo" }]
alter table public.clientes add column if not exists seguimiento jsonb not null default '[]'::jsonb
  check (jsonb_typeof(seguimiento) = 'array');

-- Los clientes inactivos que ya existían quedan como «pausado»
update public.clientes set etapa = 'pausado' where activo = false and etapa = 'activo';

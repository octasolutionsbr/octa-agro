create or replace view public.vw_dashboard_farms as
select
    id,
    organization_id,
    name,
    car_code,
    producer_name,
    total_area_ha,
    city,
    state,
    status,
    ST_Y(ST_Centroid(boundary::geometry)) as lat,
    ST_X(ST_Centroid(boundary::geometry)) as lng,
    ST_AsGeoJSON(boundary::geometry)::jsonb as geojson
from public.farms;

-- Concede direitos para as chamadas anon e autenticadas lerem a View
grant select on public.vw_dashboard_farms to authenticated;
grant select on public.vw_dashboard_farms to anon;

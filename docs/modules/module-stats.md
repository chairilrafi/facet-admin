# Modul — Statistik

KPI server-agregat untuk dashboard. Service: `src/features/...` inline `api.get`.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/overview` | `src/app/OwnerOverviewPage.tsx` | owner |
| `/console/overview` | `src/app/ConsoleOverviewPage.tsx` | superadmin |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/stats` | KPI tenant (`?from=&to=&site_id=&granularity=day\|hour`) |
| GET | `/api/console/v1/stats` | KPI lintas tenant (`?from=&to=`) |
| GET | `/api/tenant/v1/sites` | konteks |
| GET | `/api/tenant/v1/slots` | okupansi per resource (heatmap) |

## Respons tenant

`{range, sites, resources, bookings{total,paid,pending,held,cancelled,
checked_in,no_show}, revenue{total,today}, occupancy{percent,booked,capacity},
trend[]}`.

## Respons console

`{range, tenants{total,trial,active,suspended}, bookings{total,paid_today},
revenue{today,range}, trend[], top_tenants[]}`.

"Hari ini" dihitung WIB (Asia/Jakarta); tren didensifikasi (bucket kosong = 0).

## Changelog

- 2026-09-19: dokumentasi modul.

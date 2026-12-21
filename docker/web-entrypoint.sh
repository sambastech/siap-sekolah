#!/bin/sh
set -eu

esc() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

DOMAIN_ESC=$(esc "${APP_DOMAIN:-siapsekolah.sambastech.web.id}")
BRAND_ESC=$(esc "${APP_BRAND_NAME:-SIAP Sekolah}")
BRAND_FULL_ESC=$(esc "${APP_BRAND_FULL_NAME:-SIAP (Sistem Informasi Akademik Portal) Sekolah}")
COMPANY_ESC=$(esc "${APP_COMPANY_NAME:-Sambastech}")
WA_ESC=$(esc "${SUPPORT_WA_NUMBER:-6285156547056}")
REPO_ESC=$(esc "${SOURCE_REPO_URL:-https://github.com/sambastech/siap-sekolah}")
DEMO_SLUG_ESC=$(esc "${DEMO_SCHOOL_SLUG:-demo}")

SELF_BOOL="false"
if [ "${SELF_HOSTED:-}" = "true" ]; then
  SELF_BOOL="true"
fi
DEMO_BOOL="false"
DEMO_EMAIL_ESC=""
DEMO_PASS_ESC=""
if [ "${DEMO_MODE:-}" = "true" ]; then
  DEMO_BOOL="true"
  DEMO_EMAIL_ESC=$(esc "${DEMO_ADMIN_EMAIL:-admin@demo.siap.local}")
  DEMO_PASS_ESC=$(esc "${DEMO_ADMIN_PASSWORD:-Demo12345!}")
fi

cat >/usr/share/nginx/html/runtime-config.js <<EOF
window.__SIAP_CONFIG__ = {
  appDomain: "${DOMAIN_ESC}",
  brandName: "${BRAND_ESC}",
  brandFullName: "${BRAND_FULL_ESC}",
  companyName: "${COMPANY_ESC}",
  supportWa: "${WA_ESC}",
  sourceRepoUrl: "${REPO_ESC}",
  selfHosted: ${SELF_BOOL},
  demoMode: ${DEMO_BOOL},
  demoSchoolSlug: "${DEMO_SLUG_ESC}",
  demoAdminEmail: "${DEMO_EMAIL_ESC}",
  demoAdminPassword: "${DEMO_PASS_ESC}",
};
EOF

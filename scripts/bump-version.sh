#!/usr/bin/env bash
set -euo pipefail

emit_outputs() {
  {
    echo "released=$1"
    echo "version=${2#v}"
    echo "tag=$2"
  } >>"$GITHUB_OUTPUT"
}

next_tag=$(tr -d '[:space:]' <<<"${CLIFF_BUMPED_VERSION:-}")
if [[ -z "$next_tag" ]]; then
  echo "::error::git-cliff returned no version"
  exit 1
fi
[[ "$next_tag" == v* ]] || next_tag="v$next_tag"

if git rev-parse -q --verify "refs/tags/${next_tag}" >/dev/null; then
  echo "${next_tag} already exists. Nothing to release."
  emit_outputs false "$next_tag"
  exit 0
fi

if [[ "${RELEASE_KIND:-stable}" == "rc" ]]; then
  rc=$(($(git tag -l "${next_tag}-rc.*" | wc -l) + 1))
  emit_outputs true "${next_tag}-rc.${rc}"
  exit 0
fi

npm version "${next_tag#v}" --no-git-tag-version
emit_outputs true "$next_tag"

/*
 * Atlas theme presets.
 *
 * The starter ships three complete palettes. A generated project selects one
 * with scaffold.py --theme <name>, and the page can switch at runtime from the
 * top bar. All component CSS reads the CSS variables applied by app.js.
 *
 * To add a custom palette, copy a preset and change the tokens; do not edit
 * component CSS or node data colors.
 */
(function () {
  'use strict';

  var presets = {
    purple: {
      label: '默认紫',
      primary: '#6448f5',
      primaryDeep: '#4126cf',
      primaryLight: '#8f78ff',
      primarySoft: '#eeeafe',
      bg: '#f5f3fb',
      ink: '#201a38',
      inkSoft: '#4c4566',
      muted: '#8a849f',
      line: '#e8e2f5',
      lineStrong: '#d9d0f1',
      card: '#ffffff',
      accent: '#f59e0b',
      success: '#32c48d',
      heroTo: '#f2efff',
      heroGlow: 'rgba(160, 139, 255, 0.18)',
      graphBg: '#f8f5ff',
      graphGlow: 'rgba(114, 82, 246, 0.10)',
      graphRing: 'rgba(131, 100, 247, 0.07)',
      graphGrid: 'rgba(122, 96, 211, 0.028)',
      abilityBg: '#fcfbff',
      abilityGlow: 'rgba(190, 171, 255, 0.12)',
      abilityWarm: 'rgba(255, 193, 105, 0.10)',
      pillBg: 'rgba(238, 232, 255, 0.92)',
      pillHover: '#f8f5ff',
      course: {
        categories: {
          course: { color: '#2638D8', light: '#9790FF', shadow: 'rgba(62, 123, 250, 0.45)' },
          level1: { color: '#5E57FE', light: '#9790FF', shadow: 'rgba(94, 87, 254, 0.45)' },
          level2: { color: '#8978FF', light: '#BEB0FF', shadow: 'rgba(137, 120, 255, 0.40)' },
          level3: { color: '#B49BFF', light: '#DBCBFF', shadow: 'rgba(180, 155, 255, 0.40)' }
        },
        edges: {
          root: '#2638D8',
          soft: 'rgba(137, 120, 255, 0.48)',
          tool: 'rgba(180, 155, 255, 0.55)',
          sequence: '#F59E0B'
        },
        chart: ['#5B8FF9', '#9270FF', '#36CFC9', '#73D13D'],
        tags: {
          '重点': '#F97316',
          '难点': '#EF4444',
          '易错点': '#F43F5E',
          '混淆点': '#A855F7',
          '思政': '#F59E0B',
          '岗位': '#0EA5E9'
        }
      },
      ability: {
        columns: [
          { color: '#7E26FF', soft: 'rgba(126, 38, 255, 0.10)', text: '#ffffff' },
          { color: '#F4C95D', soft: 'rgba(255, 222, 107, 0.16)', text: '#684b10' },
          { color: '#F5B73C', soft: 'rgba(252, 195, 81, 0.13)', text: '#684b10' },
          { color: '#FB9A2B', soft: 'rgba(255, 179, 16, 0.12)', text: '#ffffff' },
          { color: '#FF7A00', soft: 'rgba(255, 133, 0, 0.12)', text: '#ffffff' }
        ],
        edgeTones: {
          position: '#7E26FF',
          skill: '#E7B43C',
          module: '#F59E0B',
          course: '#FB923C'
        }
      }
    },

    orange: {
      label: '暖橙',
      primary: '#F97316',
      primaryDeep: '#C2410C',
      primaryLight: '#FDBA74',
      primarySoft: '#FFF1E6',
      bg: '#FBF6F1',
      ink: '#2A1B13',
      inkSoft: '#5C4438',
      muted: '#9A7E6F',
      line: '#F0DDD0',
      lineStrong: '#E7CCB9',
      card: '#ffffff',
      accent: '#EA580C',
      success: '#16A34A',
      heroTo: '#FFF4EA',
      heroGlow: 'rgba(251, 146, 60, 0.20)',
      graphBg: '#FFF9F4',
      graphGlow: 'rgba(249, 115, 22, 0.09)',
      graphRing: 'rgba(249, 115, 22, 0.07)',
      graphGrid: 'rgba(180, 120, 80, 0.035)',
      abilityBg: '#FFFBF7',
      abilityGlow: 'rgba(251, 146, 60, 0.12)',
      abilityWarm: 'rgba(255, 193, 105, 0.14)',
      pillBg: 'rgba(255, 237, 213, 0.92)',
      pillHover: '#FFF8F1',
      course: {
        categories: {
          course: { color: '#C2410C', light: '#FDBA74', shadow: 'rgba(194, 65, 12, 0.35)' },
          level1: { color: '#EA580C', light: '#FDBA74', shadow: 'rgba(234, 88, 12, 0.35)' },
          level2: { color: '#F97316', light: '#FED7AA', shadow: 'rgba(249, 115, 22, 0.32)' },
          level3: { color: '#FB923C', light: '#FFEDD5', shadow: 'rgba(251, 146, 60, 0.30)' }
        },
        edges: {
          root: '#C2410C',
          soft: 'rgba(234, 88, 12, 0.42)',
          tool: 'rgba(251, 146, 60, 0.55)',
          sequence: '#D97706'
        },
        chart: ['#C2410C', '#F97316', '#FBBF24', '#FDBA74'],
        tags: {
          '重点': '#EA580C',
          '难点': '#DC2626',
          '易错点': '#E11D48',
          '混淆点': '#C026D3',
          '思政': '#D97706',
          '岗位': '#0891B2'
        }
      },
      ability: {
        columns: [
          { color: '#7C2D12', soft: 'rgba(124, 45, 18, 0.10)', text: '#ffffff' },
          { color: '#9A3412', soft: 'rgba(154, 52, 18, 0.10)', text: '#ffffff' },
          { color: '#C2410C', soft: 'rgba(194, 65, 12, 0.10)', text: '#ffffff' },
          { color: '#EA580C', soft: 'rgba(234, 88, 12, 0.10)', text: '#ffffff' },
          { color: '#F97316', soft: 'rgba(249, 115, 22, 0.10)', text: '#ffffff' },
          { color: '#FB923C', soft: 'rgba(251, 146, 60, 0.12)', text: '#4A2408' },
          { color: '#F59E0B', soft: 'rgba(245, 158, 11, 0.14)', text: '#68420A' },
          { color: '#B5440F', soft: 'rgba(181, 68, 15, 0.12)', text: '#ffffff' }
        ],
        edgeTones: {
          position: '#7C2D12',
          skill: '#C2410C',
          module: '#F97316',
          course: '#B5440F'
        }
      }
    },

    teal: {
      label: '青绿',
      primary: '#0F9F9A',
      primaryDeep: '#0F766E',
      primaryLight: '#5EEAD4',
      primarySoft: '#E6FAF7',
      bg: '#F2FAF9',
      ink: '#102A2A',
      inkSoft: '#3F5F5C',
      muted: '#7E9A96',
      line: '#DCEEEA',
      lineStrong: '#C7E3DD',
      card: '#ffffff',
      accent: '#0D9488',
      success: '#16A34A',
      heroTo: '#ECFDF9',
      heroGlow: 'rgba(45, 212, 191, 0.16)',
      graphBg: '#F7FEFC',
      graphGlow: 'rgba(15, 159, 154, 0.09)',
      graphRing: 'rgba(20, 184, 166, 0.07)',
      graphGrid: 'rgba(80, 150, 140, 0.035)',
      abilityBg: '#F9FFFD',
      abilityGlow: 'rgba(94, 234, 212, 0.13)',
      abilityWarm: 'rgba(250, 204, 21, 0.10)',
      pillBg: 'rgba(220, 252, 248, 0.92)',
      pillHover: '#F0FFFC',
      course: {
        categories: {
          course: { color: '#0F766E', light: '#5EEAD4', shadow: 'rgba(15, 118, 110, 0.35)' },
          level1: { color: '#0D9488', light: '#5EEAD4', shadow: 'rgba(13, 148, 136, 0.35)' },
          level2: { color: '#14B8A6', light: '#99F6E4', shadow: 'rgba(20, 184, 166, 0.32)' },
          level3: { color: '#2DD4BF', light: '#CCFBF1', shadow: 'rgba(45, 212, 191, 0.30)' }
        },
        edges: {
          root: '#0F766E',
          soft: 'rgba(20, 184, 166, 0.42)',
          tool: 'rgba(45, 212, 191, 0.55)',
          sequence: '#D97706'
        },
        chart: ['#0F766E', '#14B8A6', '#2DD4BF', '#99F6E4'],
        tags: {
          '重点': '#D97706',
          '难点': '#DC2626',
          '易错点': '#E11D48',
          '混淆点': '#7C3AED',
          '思政': '#0D9488',
          '岗位': '#0284C7'
        }
      },
      ability: {
        columns: [
          { color: '#0F766E', soft: 'rgba(15, 118, 110, 0.10)', text: '#ffffff' },
          { color: '#2DD4BF', soft: 'rgba(45, 212, 191, 0.14)', text: '#12433d' },
          { color: '#14B8A6', soft: 'rgba(20, 184, 166, 0.12)', text: '#ffffff' },
          { color: '#0D9488', soft: 'rgba(13, 148, 136, 0.12)', text: '#ffffff' },
          { color: '#115E59', soft: 'rgba(17, 94, 89, 0.12)', text: '#ffffff' }
        ],
        edgeTones: {
          position: '#0F766E',
          skill: '#14B8A6',
          module: '#0D9488',
          course: '#115E59'
        }
      }
    }
  };

  var fallback = 'purple';
  var requested = 'orange';
  if (!presets[requested]) requested = fallback;

  window.ATLAS_THEMES = presets;
  window.ATLAS_THEME_NAME = requested;
  window.ATLAS_THEME = presets[window.ATLAS_THEME_NAME];
})();

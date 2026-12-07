/* Verified manuscript values and saved MAE samples. */
window.INTRIADAPT = {
  "comparisons": [
    {
      "id": "Metropolis",
      "title": "City streets",
      "dataset": "Metropolis",
      "rgb": "assets/comparisons/Metropolis_rgb.webp",
      "width": 1024,
      "height": 1024,
      "metrics": {
        "depth": {
          "baseline": "assets/comparisons/Metropolis_depth_baseline.webp",
          "ours": "assets/comparisons/Metropolis_depth_ours.webp",
          "baseline_mae": 50.184179455945845,
          "ours_mae": 17.649301783308363,
          "unit": "m",
          "color_vmax": 141.53168563842772
        },
        "ray": {
          "baseline": "assets/comparisons/Metropolis_ray_baseline.webp",
          "ours": "assets/comparisons/Metropolis_ray_ours.webp",
          "baseline_mae": 1.3430982535428808,
          "ours_mae": 0.44460633424399065,
          "unit": "°",
          "color_vmax": 2.995120775699614
        }
      }
    },
    {
      "id": "DIODE",
      "title": "Outdoor architecture",
      "dataset": "DIODE",
      "rgb": "assets/comparisons/DIODE_rgb.webp",
      "width": 1024,
      "height": 768,
      "metrics": {
        "depth": {
          "baseline": "assets/comparisons/DIODE_depth_baseline.webp",
          "ours": "assets/comparisons/DIODE_depth_ours.webp",
          "baseline_mae": 5.734512536901391,
          "ours_mae": 3.937801592396946,
          "unit": "m",
          "color_vmax": 21.52025215148927
        },
        "ray": {
          "baseline": "assets/comparisons/DIODE_ray_baseline.webp",
          "ours": "assets/comparisons/DIODE_ray_ours.webp",
          "baseline_mae": 2.152838393311125,
          "ours_mae": 0.4742489585801285,
          "unit": "°",
          "color_vmax": 5.0578159046173115
        }
      }
    },
    {
      "id": "KITTI_09_26",
      "title": "Driving scenes",
      "dataset": "KITTI",
      "rgb": "assets/comparisons/KITTI_09_26_rgb.webp",
      "width": 750,
      "height": 375,
      "metrics": {
        "depth": {
          "baseline": "assets/comparisons/KITTI_09_26_depth_baseline.webp",
          "ours": "assets/comparisons/KITTI_09_26_depth_ours.webp",
          "baseline_mae": 3.3490257101508494,
          "ours_mae": 1.9603239109381183,
          "unit": "m",
          "color_vmax": 19.74887704849243
        },
        "ray": {
          "baseline": "assets/comparisons/KITTI_09_26_ray_baseline.webp",
          "ours": "assets/comparisons/KITTI_09_26_ray_ours.webp",
          "baseline_mae": 2.3098709940798803,
          "ours_mae": 0.5593180531575236,
          "unit": "°",
          "color_vmax": 6.233135685920714
        }
      }
    }
  ],
  "results": {
    "sequence": {
      "label": "6 benchmarks · ScanNet excluded",
      "note": "Adapt on one sequence; evaluate on held-out sequences from the same camera.",
      "caption": "Metric scores from main paper Table III",
      "point": {
        "baseline": 9.25,
        "ours": 8.37
      },
      "depth": {
        "baseline": 13.92,
        "ours": 12.47
      },
      "rows": [
        {
          "method": "VideoDA",
          "point": null,
          "depth": null,
          "rank": 10.83,
          "ours": false
        },
        {
          "method": "DA3",
          "point": null,
          "depth": 15.94,
          "rank": 6.58,
          "ours": false
        },
        {
          "method": "UniDepthV2",
          "point": 15.83,
          "depth": 29.74,
          "rank": 5.5,
          "ours": false
        },
        {
          "method": "MoGe2",
          "point": 9.48,
          "depth": 16.42,
          "rank": 5.04,
          "ours": false
        },
        {
          "method": "VGGT",
          "point": null,
          "depth": null,
          "rank": 7.83,
          "ours": false
        },
        {
          "method": "MapAnything",
          "point": 60.63,
          "depth": 75.13,
          "rank": 7.06,
          "ours": false
        },
        {
          "method": "DA3-Nested",
          "point": 12.31,
          "depth": 21.53,
          "rank": 4.51,
          "ours": false
        },
        {
          "method": "UniDepthV2*",
          "point": 12.66,
          "depth": 22.14,
          "rank": 3.53,
          "ours": false
        },
        {
          "method": "MoGe2*",
          "point": 9.25,
          "depth": 13.92,
          "rank": 4.18,
          "ours": false
        },
        {
          "method": "MapAnything*",
          "point": 48.41,
          "depth": 67.88,
          "rank": 5.74,
          "ours": false
        },
        {
          "method": "IntriAdapt*",
          "point": 8.37,
          "depth": 12.47,
          "rank": 2.79,
          "ours": true
        }
      ]
    },
    "single": {
      "label": "10 benchmarks overall · 7 metric-valid datasets",
      "note": "Independent 10-step adaptation per image; metric scores use seven valid benchmarks.",
      "caption": "Metric scores from main paper Table II",
      "point": {
        "baseline": 7.94,
        "ours": 7.26
      },
      "depth": {
        "baseline": 13.14,
        "ours": 12.11
      },
      "rows": [
        {
          "method": "DA3",
          "point": null,
          "depth": 12.78,
          "rank": 5.5,
          "ours": false
        },
        {
          "method": "MapAnything",
          "point": 16.34,
          "depth": 27.43,
          "rank": 6.57,
          "ours": false
        },
        {
          "method": "UniDepthV2",
          "point": 10.09,
          "depth": 21.28,
          "rank": 5.0,
          "ours": false
        },
        {
          "method": "MoGe2",
          "point": 7.95,
          "depth": 15.33,
          "rank": 3.58,
          "ours": false
        },
        {
          "method": "MapAnything*",
          "point": 14.68,
          "depth": 27.46,
          "rank": 5.38,
          "ours": false
        },
        {
          "method": "UniDepthV2*",
          "point": 9.35,
          "depth": 18.48,
          "rank": 3.17,
          "ours": false
        },
        {
          "method": "MoGe2*",
          "point": 7.94,
          "depth": 13.14,
          "rank": 3.16,
          "ours": false
        },
        {
          "method": "IntriAdapt*",
          "point": 7.26,
          "depth": 12.11,
          "rank": 2.39,
          "ours": true
        }
      ]
    }
  }
};

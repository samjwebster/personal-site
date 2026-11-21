---
title: "Grains of Saliency: Optimizing Saliency-based Training of Biometric Attack Detection Models"
titleBrief: "Grains of Saliency"
type: publication

description: >
    By modifying human-sourced saliency maps to produce different levels of granularity, we demonstrate improved generalization capabilities of saliency-guided iris PAD and synthetic face detection models.

year: 2024
month: 9

tags:
    - Research
    - Biometrics
    - Perceptually-guided Training

image: src/content/index/publications/GrainsOfSaliency/hero.jpg

links: {
    "IEEE": "https://ieeexplore.ieee.org/document/10744464",
    "arXiv": "https://arxiv.org/abs/2405.00650",
    "Google Scholar": "https://scholar.google.com/citations?view_op=view_citation&hl=en&user=TJohAfIAAAAJ&citation_for_view=TJohAfIAAAAJ:u5HHmVD_uO8C",
}

publicationMetadata: {
    authors: ["Colton R. Crum", "Samuel Webster", "Adam Czajka"],
    venue: "2024 IEEE International Joint Conference on Biometrics (IJCB)",
    special: "Poster Presentation",
    abstract: "Incorporating human-perceptual intelligence into model training has shown to increase the generalization capability of models in several difficult biometric tasks, such as presentation attack detection (PAD) and detection of synthetic samples. After the initial collection phase, human visual saliency (e.g., eye-tracking data, or handwritten annotations) can be integrated into model training through attention mechanisms, augmented training samples, or through human perception-related components of loss functions. Despite their successes, a vital, but seemingly neglected, aspect of any saliency-based training is the level of salience granularity (e.g., bounding boxes, single saliency maps, or saliency aggregated from multiple subjects) necessary to find a balance between reaping the full benefits of human saliency and the cost of its collection. In this paper, we explore several different levels of salience granularity and demonstrate that increased generalization capabilities of PAD and synthetic face detection can be achieved by using simple yet effective saliency post-processing techniques across several different CNNs."
}

variant: default
featured: false
---
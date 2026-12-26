'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileUp,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  GeneratedCoursePreview,
  type PreviewCourseDraft,
} from '@/app/admin/ai-control/GeneratedCoursePreview';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import {
  COURSE_CATEGORIES,
  slugifyIdentifier,
  SUPPORTED_LANGUAGES,
  type ChunkAnalysisResult,
  type CourseGenerationConfig,
  type PlannedCourseBlueprint,
  type PlannedLessonSpec,
} from '@/lib/ai/course-generator-schemas';
import {
  chunkPdfPages,
  extractPdfPagesInBrowser,
  validatePdfFile,
  type ExtractedPdfPage,
  type PdfExtractionResult,
} from '@/lib/pdf/extractor';
import type { LessonDefinition } from '@/types/database';

type PipelineStageKey =
  | 'idle'
  | 'upload'
  | 'extract'
  | 'analyze'
  | 'topics'
  | 'plan'
  | 'modules'
  | 'lessons'
  | 'validate'
  | 'save'
  | 'complete'
  | 'cancelled'
  | 'error';

const PIPELINE_STAGES: { key: PipelineStageKey; label: string }[] = [
  { key: 'upload', label: '1. PDF Upload' },
  { key: 'extract', label: '2. Extracting PDF Content' },
  { key: 'analyze', label: '3. Analyzing Pages' },
  { key: 'topics', label: '4. Identifying Topics' },
  { key: 'plan', label: '5. Designing Course Structure' },
  { key: 'modules', label: '6. Generating Modules' },
  { key: 'lessons', label: '7. Generating Lessons' },
  { key: 'validate', label: '8. Validating Content' },
  { key: 'save', label: '9. Saving to Database' },
  { key: 'complete', label: '10. Course Generation Complete' },
];

interface RecentJobRow {
  id: string;
  file_name: string;
  total_pages: number;
  pages_processed: number;
  modules_generated: number;
  lessons_generated: number;
  failed_operations: number;
  status: string;
  stage: string;
  course_slug?: string;
  course_title?: string;
  course_status?: string;
  course_exists?: boolean;
  updated_at?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfCourseGeneratorPanel({ providerConfigured }: { providerConfigured: boolean }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pdfMeta, setPdfMeta] = useState<PdfExtractionResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [config, setConfig] = useState<CourseGenerationConfig>({
    title: '',
    category: COURSE_CATEGORIES[0],
    primary_language: 'java',
    description: '',
    targetModules: 10,
    targetLessons: 20,
    targetStudentLevel: 'beginner',
    status: 'draft',
    allowAdaptiveStructure: true,
  });

  const [stage, setStage] = useState<PipelineStageKey>('idle');
  const [progressPct, setProgressPct] = useState(0);
  const [pagesProcessed, setPagesProcessed] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modulesGenerated, setModulesGenerated] = useState(0);
  const [lessonsGenerated, setLessonsGenerated] = useState(0);
  const [failedOps, setFailedOps] = useState<string[]>([]);
  const [failedLessonPlans, setFailedLessonPlans] = useState<
    { plan: PlannedLessonSpec; sortOrder: number }[]
  >([]);
  const [retryingFailed, setRetryingFailed] = useState(false);
  const [etaSeconds, setEtaSeconds] = useState<number | null>(null);
  const [statusNote, setStatusNote] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  const [jobId, setJobId] = useState<string | null>(null);
  const [analysesState, setAnalysesState] = useState<ChunkAnalysisResult[]>([]);
  const [pagesState, setPagesState] = useState<ExtractedPdfPage[]>([]);
  const [blueprintState, setBlueprintState] = useState<PlannedCourseBlueprint | null>(null);
  const [previewDraft, setPreviewDraft] = useState<PreviewCourseDraft | null>(null);
  const [regeneratingLessonSlug, setRegeneratingLessonSlug] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState<'draft' | 'published' | null>(null);
  const [savedResult, setSavedResult] = useState<{
    slug: string;
    status: 'draft' | 'published';
  } | null>(null);
  const [recentJobs, setRecentJobs] = useState<RecentJobRow[]>([]);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [jobsFeedback, setJobsFeedback] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/ai-course-generator/jobs', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.jobs)) {
        setRecentJobs(data.jobs);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const reportJob = useCallback(
    async (payload: {
      id: string;
      fileName: string;
      totalPages: number;
      pagesProcessed: number;
      modulesGenerated: number;
      lessonsGenerated: number;
      failedOperations: number;
      status: 'processing' | 'completed' | 'partial' | 'failed' | 'cancelled';
      stage: string;
      errorMessage?: string;
      courseSlug?: string;
    }) => {
      await fetch('/api/admin/ai-course-generator/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: payload.id, ...payload }),
      }).catch(() => {});
    },
    []
  );

  const handleFileSelected = async (file: File | null) => {
    setFileError(null);
    setSavedResult(null);
    setPreviewDraft(null);
    setPdfMeta(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const err = validatePdfFile(file);
    if (err) {
      setSelectedFile(null);
      setFileError(err);
      return;
    }

    setSelectedFile(file);
    const derivedTitle = file.name
      .replace(/\.pdf$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    setConfig((prev) => ({
      ...prev,
      title: prev.title || derivedTitle || 'AI Generated Course',
    }));

    // Quick initial page extraction so admin immediately sees total page count & validity
    setStage('extract');
    setStatusNote('Inspecting PDF pages...');
    try {
      const extracted = await extractPdfPagesInBrowser(file, (p) => {
        setPagesProcessed(p.processedPages);
        setTotalPages(p.totalPages);
        setProgressPct(Math.round((p.processedPages / p.totalPages) * 100));
      });
      setPdfMeta(extracted);
      setPagesState(extracted.pages);
      setTotalPages(extracted.totalPages);
      setPagesProcessed(extracted.totalPages);
      setStage('upload');
      setProgressPct(100);
      setStatusNote(
        `Ready: ${extracted.totalPages} page(s) inspected (${extracted.scannedPageNumbers.length} scanned/low-text page(s) queued for Vision OCR).`
      );
    } catch (extractErr) {
      setSelectedFile(null);
      setStage('error');
      setProgressPct(0);
      setFileError(
        extractErr instanceof Error ? extractErr.message : 'Failed to parse PDF file.'
      );
    }
  };

  const handleCancelGeneration = async () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setGenerating(false);
    setStage('cancelled');
    setEtaSeconds(null);
    setStatusNote(
      'Generation cancelled. Any partially generated lessons remain below in Preview so you can review or save them as Draft.'
    );
    if (jobId && selectedFile) {
      await reportJob({
        id: jobId,
        fileName: selectedFile.name,
        totalPages,
        pagesProcessed,
        modulesGenerated,
        lessonsGenerated,
        failedOperations: failedOps.length,
        status: 'cancelled',
        stage: 'cancelled',
      });
      await loadJobs();
    }
  };

  const handleStartGeneration = async () => {
    if (!selectedFile || !pdfMeta) {
      setFileError('Please upload a valid PDF file first.');
      return;
    }
    if (!config.title.trim()) {
      setFileError('Please enter a Course Title before starting.');
      return;
    }
    if (!providerConfigured) {
      setFileError('GEMINI_API_KEY is not configured on the server.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const currentJobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setJobId(currentJobId);
    setGenerating(true);
    setSavedResult(null);
    setFileError(null);
    setFailedOps([]);
    setFailedLessonPlans([]);
    setModulesGenerated(0);
    setLessonsGenerated(0);
    setPreviewDraft(null);
    setEtaSeconds(null);

    const localFailures: string[] = [];
    const workingPages = pdfMeta.pages.map((p) => ({ ...p }));

    try {
      await reportJob({
        id: currentJobId,
        fileName: selectedFile.name,
        totalPages: pdfMeta.totalPages,
        pagesProcessed: 0,
        modulesGenerated: 0,
        lessonsGenerated: 0,
        failedOperations: 0,
        status: 'processing',
        stage: 'analyze',
      });

      // Stage 3a: Vision OCR fallback for scanned pages
      const ocrPages = workingPages.filter((p) => p.needsOcr && p.ocrImageDataUrl);
      if (ocrPages.length > 0) {
        setStage('analyze');
        for (let i = 0; i < ocrPages.length; i++) {
          if (controller.signal.aborted) throw new Error('CANCELLED');
          const p = ocrPages[i];
          setStatusNote(`Running Gemini Vision OCR on scanned page ${p.pageNumber} (${i + 1}/${ocrPages.length})...`);
          try {
            const res = await fetch('/api/admin/ai-course-generator/ocr-page', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                pageNumber: p.pageNumber,
                imageDataUrl: p.ocrImageDataUrl,
              }),
            });
            const json = await res.json();
            if (res.ok && json.text) {
              p.text = json.text;
              p.headings = json.headings || [];
              p.charCount = json.text.length;
              p.ocrResolved = true;
            } else {
              p.unreadableReason = json.error || 'Vision OCR returned empty text.';
              localFailures.push(`OCR failed on page ${p.pageNumber}`);
            }
          } catch (err) {
            if (controller.signal.aborted) throw new Error('CANCELLED');
            p.unreadableReason = err instanceof Error ? err.message : 'OCR error';
            localFailures.push(`OCR failed on page ${p.pageNumber}`);
          }
        }
      }
      setPagesState(workingPages);

      // Stage 3b: Chunk pages and analyze each chunk with Gemini
      const chunks = chunkPdfPages(workingPages, 15, 25000);
      const analyses: ChunkAnalysisResult[] = [];
      const startedAnalyzeAt = Date.now();
      let analyzedPagesSoFar = 0;

      setStage('analyze');
      setPagesProcessed(0);

      for (let i = 0; i < chunks.length; i++) {
        if (controller.signal.aborted) throw new Error('CANCELLED');
        const chunk = chunks[i];
        setStatusNote(
          `Analyzing pages ${chunk.startPage}–${chunk.endPage} of ${pdfMeta.totalPages} (Chunk ${i + 1}/${chunks.length})...`
        );

        const res = await fetch('/api/admin/ai-course-generator/summarize-chunk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            chunkIndex: chunk.chunkIndex,
            startPage: chunk.startPage,
            endPage: chunk.endPage,
            text: chunk.text,
            headings: chunk.headings,
            subjectHint: `${config.title} (${config.primary_language})`,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.analysis) {
          const errText = json.error || 'Analysis failed';
          if (/billing|API key|rejected|not configured/i.test(errText)) {
            throw new Error(errText);
          }
          localFailures.push(`Chunk ${chunk.startPage}-${chunk.endPage}: ${errText}`);
          setFailedOps([...localFailures]);
          continue;
        }
        analyses.push(json.analysis);
        analyzedPagesSoFar = chunk.endPage;
        setPagesProcessed(analyzedPagesSoFar);
        setProgressPct(Math.round(10 + ((i + 1) / chunks.length) * 30));

        const elapsedSec = (Date.now() - startedAnalyzeAt) / 1000;
        const avgPerChunk = elapsedSec / (i + 1);
        const estRemaining = Math.round(avgPerChunk * (chunks.length - (i + 1)) + config.targetLessons * 3);
        setEtaSeconds(estRemaining);
      }

      if (analyses.length === 0) {
        throw new Error('Could not analyze any PDF chunks. Verify your Gemini API key and PDF text.');
      }
      setAnalysesState(analyses);

      // Stage 4 & 5: Identify topics & Design Basic-to-Advanced Course Structure
      setStage('topics');
      setStatusNote('Consolidating topics across all PDF sections...');
      setProgressPct(44);
      if (controller.signal.aborted) throw new Error('CANCELLED');

      setStage('plan');
      setStatusNote('Designing Basic → Intermediate → Advanced course syllabus...');
      const planRes = await fetch('/api/admin/ai-course-generator/plan-course', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          config,
          analyses,
          totalPages: pdfMeta.totalPages,
          pdfFileName: selectedFile.name,
        }),
      });
      const planJson = await planRes.json();
      if (!planRes.ok || !planJson.blueprint) {
        throw new Error(planJson.error || 'Failed to design course syllabus.');
      }

      const blueprint: PlannedCourseBlueprint = planJson.blueprint;
      setBlueprintState(blueprint);

      setStage('modules');
      setModulesGenerated(blueprint.modules.length);
      setProgressPct(52);
      setStatusNote(
        `Structured ${blueprint.modules.length} module(s) and ${blueprint.lessons.length} planned lesson(s).`
      );

      // Build initial draft object so partial cancellation still preserves progress
      const plannedModules = blueprint.modules.map((m) => ({
        slug: m.slug,
        title: m.title,
        description: m.description,
        sort_order: m.sort_order,
        difficulty: m.difficulty,
        level_tier: m.levelTier,
        estimated_hours: m.estimated_hours,
      }));

      const generatedLessons: LessonDefinition[] = [];
      const startedLessonsAt = Date.now();
      setStage('lessons');

      for (let idx = 0; idx < blueprint.lessons.length; idx++) {
        if (controller.signal.aborted) {
          if (generatedLessons.length > 0) {
            setPreviewDraft({
              slug: blueprint.slug,
              title: blueprint.title,
              subtitle: blueprint.subtitle,
              description: blueprint.description,
              category: blueprint.category,
              difficulty: blueprint.difficulty,
              primary_language: blueprint.primary_language,
              estimated_hours: blueprint.estimated_hours,
              xp_reward: blueprint.xp_reward,
              prerequisites: blueprint.prerequisites,
              learning_objectives: blueprint.learning_objectives,
              modules: plannedModules,
              lessons: generatedLessons,
            });
          }
          throw new Error('CANCELLED');
        }

        const lPlan = blueprint.lessons[idx];
        setStatusNote(
          `Generating Lesson ${idx + 1}/${blueprint.lessons.length}: "${lPlan.title}" (Pages ${lPlan.source_pages.join(', ')})...`
        );

        const pageSet = new Set(lPlan.source_pages);
        const matchingPages = workingPages.filter((p) => pageSet.has(p.pageNumber));
        const excerpts = matchingPages
          .map((p) => `--- PAGE ${p.pageNumber} ---\n${p.text}`)
          .join('\n\n')
          .slice(0, 18000);
        const relAnalyses = analyses.filter((a) =>
          lPlan.source_pages.some((pg) => pg >= a.startPage && pg <= a.endPage)
        );

        try {
          const lRes = await fetch('/api/admin/ai-course-generator/generate-lesson', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              courseSlug: blueprint.slug,
              courseTitle: blueprint.title,
              language: blueprint.primary_language,
              lessonPlan: lPlan,
              sortOrder: idx + 1,
              sourceExcerpts: excerpts,
              relevantAnalyses: relAnalyses.length > 0 ? relAnalyses : analyses.slice(0, 2),
            }),
          });
          const lJson = await lRes.json();
          if (!lRes.ok || !lJson.lesson) {
            localFailures.push(`Lesson "${lPlan.title}": ${lJson.error || 'Generation failed'}`);
            setFailedOps([...localFailures]);
            setFailedLessonPlans((prev) => [...prev, { plan: lPlan, sortOrder: idx + 1 }]);
          } else {
            generatedLessons.push(lJson.lesson);
            setLessonsGenerated(generatedLessons.length);
          }
        } catch (err) {
          if (controller.signal.aborted) throw new Error('CANCELLED');
          localFailures.push(
            `Lesson "${lPlan.title}": ${err instanceof Error ? err.message : 'Network error'}`
          );
          setFailedOps([...localFailures]);
          setFailedLessonPlans((prev) => [...prev, { plan: lPlan, sortOrder: idx + 1 }]);
        }

        setProgressPct(52 + Math.round(((idx + 1) / blueprint.lessons.length) * 38));
        const elapsedSec = (Date.now() - startedLessonsAt) / 1000;
        const avgPerLesson = elapsedSec / (idx + 1);
        setEtaSeconds(Math.round(avgPerLesson * (blueprint.lessons.length - (idx + 1))));
      }

      if (generatedLessons.length === 0) {
        throw new Error('All lesson generation calls failed. Check failed operations details.');
      }

      // Stage 8: Validate Content & assemble Review Draft
      setStage('validate');
      setProgressPct(94);
      setStatusNote('Validating generated modules, lessons, quizzes, and exercises...');

      const assembledDraft: PreviewCourseDraft = {
        slug: blueprint.slug,
        title: blueprint.title,
        subtitle: blueprint.subtitle,
        description: blueprint.description,
        category: blueprint.category,
        difficulty: blueprint.difficulty,
        primary_language: blueprint.primary_language,
        estimated_hours: blueprint.estimated_hours,
        xp_reward: blueprint.xp_reward,
        prerequisites: blueprint.prerequisites,
        learning_objectives: blueprint.learning_objectives,
        modules: plannedModules,
        lessons: generatedLessons,
      };
      setPreviewDraft(assembledDraft);
      setEtaSeconds(0);

      // Save automatically ONLY if admin explicitly chose "published" or keep in review/save draft
      setStage('save');
      setProgressPct(97);
      setStatusNote(`Saving course as "${config.status}" to Course Management...`);
      await saveDraftToDatabase(assembledDraft, config.status, currentJobId, localFailures.length);

      setStage('complete');
      setProgressPct(100);
      setStatusNote(
        `Course generation complete! "${assembledDraft.title}" (${assembledDraft.modules.length} modules, ${assembledDraft.lessons.length} lessons) is ready.`
      );
      await loadJobs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'CANCELLED') return;
      setStage('error');
      setEtaSeconds(null);
      setFileError(msg);
      setStatusNote(`Pipeline stopped: ${msg}`);
      await reportJob({
        id: currentJobId,
        fileName: selectedFile.name,
        totalPages: pdfMeta.totalPages,
        pagesProcessed,
        modulesGenerated,
        lessonsGenerated,
        failedOperations: localFailures.length + 1,
        status: lessonsGenerated > 0 ? 'partial' : 'failed',
        stage: 'error',
        errorMessage: msg,
      });
      await loadJobs();
    } finally {
      setGenerating(false);
    }
  };

  const saveDraftToDatabase = async (
    draftToSave: PreviewCourseDraft,
    targetStatus: 'draft' | 'published',
    activeJobId: string | null,
    failureCount = 0
  ) => {
    setSavingMode(targetStatus);
    setFileError(null);
    try {
      const res = await fetch('/api/admin/ai-course-generator/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: activeJobId ?? undefined,
          slug: draftToSave.slug,
          title: draftToSave.title,
          subtitle: draftToSave.subtitle,
          description: draftToSave.description,
          category: draftToSave.category,
          difficulty: draftToSave.difficulty,
          status: targetStatus,
          estimated_hours: draftToSave.estimated_hours,
          xp_reward: draftToSave.xp_reward,
          primary_language: draftToSave.primary_language,
          prerequisites: draftToSave.prerequisites,
          learning_objectives: draftToSave.learning_objectives,
          source_pdf_name: selectedFile?.name,
          source_page_count: pdfMeta?.totalPages,
          unreadable_pages: pdfMeta?.unreadablePages ?? [],
          modules: draftToSave.modules,
          lessons: draftToSave.lessons,
          overwriteExisting: Boolean(savedResult && savedResult.slug === draftToSave.slug),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.duplicate) {
          const uniqueSlug = slugifyIdentifier(`${draftToSave.slug}-${Date.now().toString().slice(-4)}`);
          setPreviewDraft((prev) => (prev ? { ...prev, slug: uniqueSlug } : prev));
        }
        throw new Error(json.error || 'Failed to save course to database.');
      }

      setSavedResult({ slug: json.slug, status: targetStatus });
      if (activeJobId && selectedFile && pdfMeta) {
        await reportJob({
          id: activeJobId,
          fileName: selectedFile.name,
          totalPages: pdfMeta.totalPages,
          pagesProcessed: pdfMeta.totalPages,
          modulesGenerated: draftToSave.modules.length,
          lessonsGenerated: draftToSave.lessons.length,
          failedOperations: failureCount,
          status: failureCount > 0 ? 'partial' : 'completed',
          stage: 'complete',
          courseSlug: json.slug,
        });
      }
      await loadJobs();
    } finally {
      setSavingMode(null);
    }
  };

  const handleRegenerateLesson = async (lessonSlug: string) => {
    if (!previewDraft) return;
    const existing = previewDraft.lessons.find((l) => l.slug === lessonSlug);
    if (!existing) return;

    setRegeneratingLessonSlug(lessonSlug);
    setFileError(null);
    try {
      const planned = blueprintState?.lessons.find((l) => l.slug === lessonSlug) ?? {
        slug: existing.slug,
        module_slug: existing.module_slug,
        title: existing.title,
        description: existing.concept_summary,
        difficulty: existing.difficulty,
        levelTier: existing.level_tier || 'basic',
        estimated_minutes: existing.estimated_minutes,
        source_pages: existing.source_pages?.length ? existing.source_pages : [1],
        key_topics: [existing.title],
      };

      const pageSet = new Set(planned.source_pages);
      const excerpts = pagesState
        .filter((p) => pageSet.has(p.pageNumber))
        .map((p) => `--- PAGE ${p.pageNumber} ---\n${p.text}`)
        .join('\n\n')
        .slice(0, 18000);
      const relAnalyses = analysesState.filter((a) =>
        planned.source_pages.some((pg) => pg >= a.startPage && pg <= a.endPage)
      );

      const res = await fetch('/api/admin/ai-course-generator/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseSlug: previewDraft.slug,
          courseTitle: previewDraft.title,
          language: previewDraft.primary_language,
          lessonPlan: planned,
          sortOrder: existing.sort_order,
          sourceExcerpts: excerpts,
          relevantAnalyses: relAnalyses.length > 0 ? relAnalyses : analysesState.slice(0, 2),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.lesson) {
        throw new Error(json.error || 'Failed to regenerate lesson.');
      }

      setPreviewDraft({
        ...previewDraft,
        lessons: previewDraft.lessons.map((l) => (l.slug === lessonSlug ? json.lesson : l)),
      });
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Lesson regeneration failed.');
    } finally {
      setRegeneratingLessonSlug(null);
    }
  };

  const handleRetryFailedLessons = async () => {
    if (!previewDraft || failedLessonPlans.length === 0) return;
    setRetryingFailed(true);
    setFileError(null);
    const remaining: { plan: PlannedLessonSpec; sortOrder: number }[] = [];
    const nextOps: string[] = [];
    let updatedLessons = [...previewDraft.lessons];

    try {
      for (const item of failedLessonPlans) {
        const lPlan = item.plan;
        const pageSet = new Set(lPlan.source_pages);
        const excerpts = pagesState
          .filter((p) => pageSet.has(p.pageNumber))
          .map((p) => `--- PAGE ${p.pageNumber} ---\n${p.text}`)
          .join('\n\n')
          .slice(0, 18000);
        const relAnalyses = analysesState.filter((a) =>
          lPlan.source_pages.some((pg) => pg >= a.startPage && pg <= a.endPage)
        );

        try {
          const res = await fetch('/api/admin/ai-course-generator/generate-lesson', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              courseSlug: previewDraft.slug,
              courseTitle: previewDraft.title,
              language: previewDraft.primary_language,
              lessonPlan: lPlan,
              sortOrder: item.sortOrder,
              sourceExcerpts: excerpts,
              relevantAnalyses: relAnalyses.length > 0 ? relAnalyses : analysesState.slice(0, 2),
            }),
          });
          const json = await res.json();
          if (res.ok && json.lesson) {
            updatedLessons = updatedLessons.filter((l) => l.slug !== json.lesson.slug);
            updatedLessons.push(json.lesson);
            updatedLessons.sort((a, b) => a.sort_order - b.sort_order);
          } else {
            remaining.push(item);
            nextOps.push(`Lesson "${lPlan.title}": ${json.error || 'Generation failed'}`);
          }
        } catch (err) {
          remaining.push(item);
          nextOps.push(
            `Lesson "${lPlan.title}": ${err instanceof Error ? err.message : 'Network error'}`
          );
        }
      }

      setPreviewDraft({ ...previewDraft, lessons: updatedLessons });
      setLessonsGenerated(updatedLessons.length);
      setFailedLessonPlans(remaining);
      setFailedOps(nextOps);
    } finally {
      setRetryingFailed(false);
    }
  };

  const handleDeleteJobOrCourse = async (job: RecentJobRow, deleteCourse: boolean) => {
    const label =
      deleteCourse && job.course_slug
        ? `Delete the course "${job.course_title || job.course_slug}" from Course Management and remove this entry?`
        : `Remove job entry "${job.file_name}"?`;
    if (!window.confirm(label)) return;

    setDeletingJobId(job.id);
    setJobsFeedback(null);
    try {
      const qs = new URLSearchParams({
        jobId: job.id,
        deleteCourse: String(deleteCourse),
        ...(job.course_slug ? { courseSlug: job.course_slug } : {}),
      });
      const res = await fetch(`/api/admin/ai-course-generator/jobs?${qs.toString()}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.ok) {
        if (deleteCourse && json.deletedCourseSlug) {
          setJobsFeedback(`Deleted course "${job.course_title || json.deletedCourseSlug}" cleanly.`);
          if (savedResult?.slug === json.deletedCourseSlug) {
            setSavedResult(null);
          }
        } else {
          setJobsFeedback(`Removed job entry for "${job.file_name}".`);
        }
        await loadJobs();
      } else {
        setFileError(json.error || 'Failed to delete course.');
      }
    } finally {
      setDeletingJobId(null);
    }
  };

  const currentStageIndex = PIPELINE_STAGES.findIndex((s) => s.key === stage);

  return (
    <div className="space-y-6">
      {/* Top Split: A. PDF Upload + B. Course Configuration */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* A. PDF Upload Section */}
        <div className="template-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-heading">
              <FileUp className="h-5 w-5 text-[#3583C6]" /> Upload Educational PDF
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              Drag &amp; drop a textbook, lecture notes, or study material PDF (up to 80 MB). Every page is extracted and indexed.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                void handleFileSelected(dropped);
              }}
              onClick={() => !generating && fileInputRef.current?.click()}
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? 'border-[#3583C6] bg-[#E8F1FA]/80 dark:bg-sky-950/30'
                  : 'border-border-strong bg-bg-primary hover:border-[#5BA8E2] hover:bg-bg-elevated/40'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F1FA] text-[#3583C6] dark:bg-[#1c2c3c]">
                <FileUp className="h-6 w-6" />
              </div>
              <p className="mt-3 text-xs font-semibold text-text-heading">
                Drag &amp; drop your PDF here, or click to browse
              </p>
              <p className="mt-1 text-[11px] text-text-muted">
                PDF only · Scanned pages supported via Gemini Vision OCR
              </p>
            </div>

            {selectedFile && (
              <div className="mt-4 rounded-xl border border-[#CFE3F5] bg-[#E8F1FA]/60 p-3.5 text-xs dark:border-[#29425a] dark:bg-[#1c2c3c]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-text-heading">{selectedFile.name}</p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      Size: <strong>{formatBytes(selectedFile.size)}</strong>
                      {pdfMeta && (
                        <>
                          {' '}
                          · Pages: <strong>{pdfMeta.totalPages}</strong>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => {
                      setSelectedFile(null);
                      setPdfMeta(null);
                      setPreviewDraft(null);
                      setStage('idle');
                      setProgressPct(0);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    title="Remove PDF"
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {pdfMeta && pdfMeta.unreadablePages.length > 0 && (
                  <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                    Note: {pdfMeta.unreadablePages.length} page(s) had unreadable streams or exceeded the OCR cap (pages {pdfMeta.unreadablePages.slice(0, 8).join(', ')}).
                  </p>
                )}
              </div>
            )}

            {fileError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{fileError}</span>
              </div>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-[#DCE6C8] bg-[#F5F9EB] p-3 text-[11px] text-[#2C3A1D]">
            <p className="font-semibold">Basic → Intermediate → Advanced Engine</p>
            <p className="mt-0.5">
              Analyzes PDF chunks sequentially, structures modules progressively, and validates every lesson, quiz, and coding exercise before saving.
            </p>
          </div>
        </div>

        {/* B. Course Configuration */}
        <div className="template-card space-y-4 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-heading">
                <Wand2 className="h-5 w-5 text-[#3583C6]" /> Course Configuration
              </h2>
              <p className="text-xs text-text-muted">
                Configure syllabus defaults (10 modules, 20 lessons, Basic → Advanced, Draft by default).
              </p>
            </div>
            <span className="rounded-full bg-[#EAF4DF] px-3 py-1 text-[11px] font-semibold text-[#4C7A2B]">
              Basic → Intermediate → Advanced
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-text-muted">Course Title *</label>
              <input
                value={config.title}
                onChange={(e) => setConfig({ ...config, title: e.target.value })}
                placeholder="e.g. Complete Java Programming"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">Course Category</label>
              <select
                value={config.category}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    category: e.target.value as (typeof COURSE_CATEGORIES)[number],
                  })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                {COURSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">
                Programming Language / Subject
              </label>
              <select
                value={config.primary_language}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    primary_language: e.target.value as (typeof SUPPORTED_LANGUAGES)[number],
                  })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs uppercase text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">Target Student Level</label>
              <select
                value={config.targetStudentLevel}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    targetStudentLevel: e.target.value as 'beginner' | 'intermediate' | 'advanced',
                  })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs capitalize text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                <option value="beginner">Beginner (Start from scratch)</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Modules (~)</label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={config.targetModules}
                  onChange={(e) => setConfig({ ...config, targetModules: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Lessons (~)</label>
                <input
                  type="number"
                  min={3}
                  max={40}
                  value={config.targetLessons}
                  onChange={(e) => setConfig({ ...config, targetLessons: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">Initial Save Status</label>
              <select
                value={config.status}
                onChange={(e) =>
                  setConfig({ ...config, status: e.target.value as 'draft' | 'published' })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                <option value="draft">Draft (Review before publishing)</option>
                <option value="published">Published (Live in student catalog)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-text-muted">
              Course Description (optional — AI enriches from PDF)
            </label>
            <textarea
              rows={2}
              value={config.description}
              onChange={(e) => setConfig({ ...config, description: e.target.value })}
              placeholder="Describe the focus or leave blank for AI to synthesize from the PDF..."
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-2.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs">
            <div>
              <p className="font-semibold text-text-heading">Adaptive Syllabus Sizing</p>
              <p className="text-[11px] text-text-muted">
                Allow AI to adjust module and lesson counts based on the actual PDF depth
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.allowAdaptiveStructure}
              onChange={(e) =>
                setConfig({ ...config, allowAdaptiveStructure: e.target.checked })
              }
              className="h-4 w-4 accent-[#3583C6]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <SpecularButton
              type="button"
              variant="blue"
              size="custom"
              disabled={generating || !pdfMeta || !providerConfigured}
              onClick={handleStartGeneration}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {generating ? 'Generating Course from PDF...' : 'Generate Course from PDF'}
            </SpecularButton>

            {generating && (
              <button
                type="button"
                onClick={handleCancelGeneration}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" /> Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* C. Live 10-Stage Generation Progress Dashboard */}
      {stage !== 'idle' && (
        <div className="template-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-text-heading">
                Live Course Generation Pipeline
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">{statusNote}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {etaSeconds !== null && etaSeconds > 0 && generating && (
                <span className="inline-flex items-center gap-1 text-text-muted">
                  <Clock className="h-3.5 w-3.5" /> ~{etaSeconds}s remaining
                </span>
              )}
              <span className="font-mono text-sm font-bold text-[#3583C6]">{progressPct}%</span>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated">
            <div
              className="template-progress-fill h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.max(2, progressPct)}%` }}
            />
          </div>

          {/* Real Telemetry Counters */}
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs">
              <p className="text-text-muted">Pages Processed</p>
              <p className="mt-0.5 font-display text-lg font-bold text-text-heading">
                {pagesProcessed} / {totalPages}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs">
              <p className="text-text-muted">Modules Generated</p>
              <p className="mt-0.5 font-display text-lg font-bold text-text-heading">
                {modulesGenerated}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs">
              <p className="text-text-muted">Lessons Generated</p>
              <p className="mt-0.5 font-display text-lg font-bold text-text-heading">
                {lessonsGenerated}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs">
              <p className="text-text-muted">Failed Operations</p>
              <p
                className={`mt-0.5 font-display text-lg font-bold ${
                  failedOps.length > 0 ? 'text-rose-600' : 'text-[#4C7A2B]'
                }`}
              >
                {failedOps.length}
              </p>
            </div>
          </div>

          {/* 10-Stage Checklist */}
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE_STAGES.map((st, idx) => {
              const isDone =
                stage === 'complete' || (currentStageIndex > idx && currentStageIndex !== -1);
              const isActive = stage === st.key;
              return (
                <div
                  key={st.key}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-medium ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : isActive
                        ? 'border-[#3583C6] bg-[#E8F1FA] text-[#1D5B9B] dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                        : 'border-border-subtle bg-bg-primary text-text-muted'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : isActive && generating ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#3583C6]" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-current opacity-40" />
                  )}
                  <span className="truncate">{st.label}</span>
                </div>
              );
            })}
          </div>

          {failedOps.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Partial Failures ({failedOps.length}):</p>
                {failedLessonPlans.length > 0 && previewDraft && !generating && (
                  <button
                    type="button"
                    disabled={retryingFailed}
                    onClick={handleRetryFailedLessons}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    {retryingFailed ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    Retry Failed Lessons ({failedLessonPlans.length})
                  </button>
                )}
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px]">
                {failedOps.slice(0, 6).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* D. Complete Course Preview & Review */}
      {previewDraft && (
        <GeneratedCoursePreview
          draft={previewDraft}
          onChange={setPreviewDraft}
          onRegenerateLesson={handleRegenerateLesson}
          regeneratingLessonSlug={regeneratingLessonSlug}
          onSaveCourse={(targetStatus) =>
            saveDraftToDatabase(previewDraft, targetStatus, jobId, failedOps.length)
          }
          savingMode={savingMode}
          savedResult={savedResult}
        />
      )}

      {/* Recent Generation Jobs */}
      {recentJobs.length > 0 && (
        <div className="template-card overflow-x-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-text-heading">
              Recent PDF Course Generation Jobs
            </h3>
            {jobsFeedback && (
              <span className="rounded-full bg-[#EAF4DF] px-3 py-1 text-[11px] font-semibold text-[#4C7A2B]">
                {jobsFeedback}
              </span>
            )}
          </div>
          <table className="mt-3 w-full text-left text-xs">
            <thead className="border-b border-border-subtle text-[11px] uppercase text-text-muted">
              <tr>
                <th className="py-2 pr-3">PDF File / Course</th>
                <th className="py-2 pr-3">Pages</th>
                <th className="py-2 pr-3">Modules / Lessons</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Updated</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {recentJobs.map((j) => (
                <tr key={j.id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium text-text-heading">{j.file_name}</p>
                    {j.course_slug && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-mono text-[#3583C6]">
                          {j.course_title || j.course_slug}
                        </span>
                        {j.course_exists && j.course_status && (
                          <span className="rounded-full bg-[#E8F1FA] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#1D5B9B]">
                            {j.course_status}
                          </span>
                        )}
                        {j.course_exists && (
                          <Link
                            href={`/admin/lessons?course=${encodeURIComponent(j.course_slug)}`}
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#4C7A2B] hover:underline"
                          >
                            Edit <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px]">
                    {j.pages_processed}/{j.total_pages}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px]">
                    {j.modules_generated}M / {j.lessons_generated}L
                  </td>
                  <td className="py-2.5 pr-3 capitalize">{j.status}</td>
                  <td className="py-2.5 pr-3 text-text-muted">
                    {j.updated_at ? new Date(j.updated_at).toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5 text-right">
                    {j.course_exists && j.course_slug ? (
                      <button
                        type="button"
                        disabled={deletingJobId === j.id}
                        onClick={() => handleDeleteJobOrCourse(j, true)}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
                      >
                        {deletingJobId === j.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Delete Course
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={deletingJobId === j.id}
                        onClick={() => handleDeleteJobOrCourse(j, false)}
                        title="Remove job entry"
                        className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-bg-primary px-2.5 py-1 text-[11px] font-medium text-text-muted transition hover:border-rose-200 hover:text-rose-600 disabled:opacity-50"
                      >
                        {deletingJobId === j.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

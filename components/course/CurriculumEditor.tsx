'use client';

import { useState } from 'react';
import { BookOpen, Plus, ChevronDown, ChevronRight, XCircle, Upload, Paperclip, PlayCircle, Trash2 } from 'lucide-react';
import { LESSON_TYPES, LessonIcon, lessonTypeLabel } from './lessonTypes';
import { LessonVideoStatus, VideoUploadModal, VideoPreviewModal } from './LessonVideo';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const MATERIAL_TYPES = ['PDF', 'NOTES', 'SLIDE', 'ASSIGNMENT', 'REFERENCE'];

const ACCEPTED_FILES = '.pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png';

type ModalType = 'subject' | 'module' | 'lesson' | 'material' | null;

const EMPTY_FORM = { title: '', description: '', type: 'RECORDED_VIDEO', isFree: false, materialType: 'PDF' };

interface CurriculumEditorProps {
  course: any;
  onChanged: () => void;
  /** Teacher users available for subject assignment. Omit to hide assignment (teacher view). */
  teachers?: any[];
}

/**
 * Subject → Module → Lesson tree with create actions, high-quality video
 * uploads and material uploads. Shared by the admin and teacher course pages; the backend
 * enforces which courses a teacher may edit.
 */
export default function CurriculumEditor({ course, onChanged, teachers }: CurriculumEditorProps) {
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(
    new Set(course.subjects?.[0] ? [course.subjects[0].id] : []),
  );
  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    new Set(course.subjects?.[0]?.modules?.[0] ? [course.subjects[0].modules[0].id] : []),
  );

  const [modalType, setModalType] = useState<ModalType>(null);
  const [modalParentId, setModalParentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Live courses get their videos from class recordings; recorded courses have no live lessons.
  const live = course.type === 'LIVE';
  const lessonTypes = LESSON_TYPES.filter((t) => t.value !== (live ? 'RECORDED_VIDEO' : 'LIVE_CLASS'));
  const emptyForm = { ...EMPTY_FORM, type: lessonTypes[0].value };
  const [formData, setFormData] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [videoLesson, setVideoLesson] = useState<any>(null);
  const [previewVideo, setPreviewVideo] = useState<any>(null);

  const toggle = (set: Set<string>, setter: (s: Set<string>) => void, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  };

  const openModal = (type: ModalType, parentId: string) => {
    setFormData(emptyForm);
    setFile(null);
    setModalType(type);
    setModalParentId(parentId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modalType !== 'material' && !formData.title) return toast.error('Title is required');
    if (modalType === 'material' && !file) return toast.error('Choose a file to upload');

    setSubmitting(true);
    try {
      if (modalType === 'subject') {
        await api.post(`/courses/${course.id}/subjects`, { title: formData.title, description: formData.description });
      } else if (modalType === 'module') {
        await api.post(`/courses/subjects/${modalParentId}/modules`, { title: formData.title, description: formData.description });
      } else if (modalType === 'lesson') {
        await api.post(`/courses/modules/${modalParentId}/lessons`, {
          title: formData.title,
          description: formData.description,
          type: formData.type,
          isFree: formData.isFree,
        });
      } else if (modalType === 'material' && file) {
        // 1) signed upload URL  2) PUT the file straight to storage  3) confirm
        const mimeType = file.type || 'application/octet-stream';
        const { data: { data: upload } } = await api.post(`/materials/lesson/${modalParentId}/upload-url`, {
          fileName: file.name,
          mimeType,
          fileSize: file.size,
        });
        const put = await fetch(upload.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': upload.contentType } })
          .catch(() => {
            throw new Error('Could not reach file storage. Check that the R2 bucket CORS policy allows PUT from this site.');
          });
        if (!put.ok) throw new Error(`Upload to storage failed (${put.status}).`);
        await api.post(`/materials/lesson/${modalParentId}/complete`, {
          storageKey: upload.storageKey,
          uploadToken: upload.uploadToken,
          mimeType,
          title: formData.title || file.name,
          description: formData.description || undefined,
          type: formData.materialType,
        });
      }
      toast.success(modalType === 'material' ? 'Material uploaded' : `${modalType} created`);
      setModalType(null);
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const assignTeacher = async (subjectId: string, teacherUserId: string) => {
    if (!teacherUserId) return;
    try {
      await api.post(`/courses/subjects/${subjectId}/teachers`, { teacherId: teacherUserId });
      toast.success('Teacher assigned');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const unassignTeacher = async (subjectId: string, teacherProfileId: string) => {
    try {
      await api.delete(`/courses/subjects/${subjectId}/teachers/${teacherProfileId}`);
      toast.success('Teacher removed');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const deleteVideo = async (lesson: any) => {
    if (!confirm(`Delete the video for "${lesson.title}"? Students will no longer be able to watch it.`)) return;
    try {
      await api.delete(`/videos/${lesson.video.id}`);
      toast.success('Video deleted');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const togglePublished = async (lesson: any) => {
    try {
      await api.patch(`/courses/lessons/${lesson.id}`, { isPublished: !lesson.isPublished });
      toast.success(lesson.isPublished ? 'Lesson unpublished' : 'Lesson published');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-900 font-display">Curriculum</h2>
        <button
          onClick={() => openModal('subject', course.id)}
          className="text-sm font-medium text-brand-600 hover:text-brand-700 flex items-center gap-1"
        >
          <Plus size={16} /> Add Subject
        </button>
      </div>

      <div className="space-y-4">
        {!course.subjects?.length ? (
          <div className="card p-12 text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <BookOpen size={24} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">Empty Curriculum</h3>
            <p className="text-sm text-slate-500 mb-4">Start building the course by adding the first subject.</p>
            <button onClick={() => openModal('subject', course.id)} className="btn-primary mx-auto">
              Add Subject
            </button>
          </div>
        ) : (
          course.subjects.map((subject: any) => (
            <div key={subject.id} className="card overflow-hidden">
              <div
                className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => toggle(expandedSubjects, setExpandedSubjects, subject.id)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="text-slate-400">
                    {expandedSubjects.has(subject.id) ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                  </div>
                  <h3 className="font-semibold text-slate-900 truncate">Subject: {subject.title}</h3>
                  <span className="text-xs font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full flex-shrink-0">
                    {subject.modules?.length || 0} Modules
                  </span>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); openModal('module', subject.id); }}
                  className="text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
                >
                  + Add Module
                </button>
              </div>

              {expandedSubjects.has(subject.id) && (
                <div className="p-4 space-y-3">
                  {teachers && (
                    <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
                      <span className="text-xs font-medium text-slate-500">Teachers:</span>
                      {subject.teachers?.map((ts: any) => (
                        <span key={ts.teacher.id} className="badge-brand inline-flex items-center gap-1">
                          {ts.teacher.displayName || `${ts.teacher.firstName} ${ts.teacher.lastName}`}
                          <button
                            onClick={() => unassignTeacher(subject.id, ts.teacher.id)}
                            className="hover:text-red-600"
                            aria-label="Remove teacher"
                          >
                            <XCircle size={12} />
                          </button>
                        </span>
                      ))}
                      <select
                        className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-600"
                        value=""
                        onChange={(e) => assignTeacher(subject.id, e.target.value)}
                      >
                        <option value="">+ Assign teacher</option>
                        {teachers
                          .filter((t) => t.teacherProfile && !subject.teachers?.some((ts: any) => ts.teacher.id === t.teacherProfile.id))
                          .map((t) => (
                            <option key={t.id} value={t.id}>{t.teacherProfile.displayName || t.email}</option>
                          ))}
                      </select>
                    </div>
                  )}
                  {!subject.modules?.length ? (
                    <p className="text-sm text-slate-500 text-center py-4">No modules in this subject.</p>
                  ) : (
                    subject.modules.map((module: any) => (
                      <div key={module.id} className="border border-slate-200 rounded-xl overflow-hidden">
                        <div
                          className="p-3 bg-white flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                          onClick={() => toggle(expandedModules, setExpandedModules, module.id)}
                        >
                          <div className="flex items-center gap-3 pl-2 min-w-0">
                            <div className="text-slate-400">
                              {expandedModules.has(module.id) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                            </div>
                            <h4 className="font-medium text-slate-800 truncate">Module: {module.title}</h4>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); openModal('lesson', module.id); }}
                            className="text-xs font-medium text-slate-600 hover:text-brand-600 transition-colors flex items-center gap-1 flex-shrink-0"
                          >
                            <Plus size={14} /> Add Lesson
                          </button>
                        </div>

                        {expandedModules.has(module.id) && (
                          <div className="bg-slate-50 border-t border-slate-200 p-3 space-y-2">
                            {!module.lessons?.length ? (
                              <p className="text-xs text-slate-500 text-center py-2">No lessons in this module.</p>
                            ) : (
                              module.lessons.map((lesson: any) => (
                                <div key={lesson.id} className="bg-white p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
                                  <div className="flex items-center gap-3 pl-2 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 flex-shrink-0">
                                      <LessonIcon type={lesson.type} />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-sm font-medium text-slate-900 flex items-center gap-2 flex-wrap">
                                        {lesson.title}
                                        {lesson.isFree && <span className="text-[10px] uppercase font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">Free Preview</span>}
                                        {!lesson.isPublished && <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">Draft</span>}
                                      </div>
                                      <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                                        <span>{lessonTypeLabel(lesson.type)}</span>
                                        {lesson.video && <span>·</span>}
                                        {lesson.video && <LessonVideoStatus video={lesson.video} onSettled={onChanged} />}
                                        {lesson._count?.materials > 0 && (
                                          <span className="flex items-center gap-1"><Paperclip size={11} /> {lesson._count.materials}</span>
                                        )}
                                        {lesson.teacher?.displayName && <span>· {lesson.teacher.displayName}</span>}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2 flex-shrink-0">
                                    {lesson.video?.status === 'READY' && (
                                      <button
                                        onClick={() => setPreviewVideo(lesson.video)}
                                        className="text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-2 py-1 rounded flex items-center gap-1"
                                      >
                                        <PlayCircle size={12} /> Preview
                                      </button>
                                    )}
                                    {!live && (lesson.type === 'RECORDED_VIDEO' || lesson.video) && lesson.video?.status !== 'PROCESSING' && (
                                      <button
                                        onClick={() => setVideoLesson(lesson)}
                                        className="text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-2 py-1 rounded"
                                      >
                                        {!lesson.video ? '+ Upload Video' : lesson.video.status === 'UPLOADING' ? 'Resume Upload' : 'Replace Video'}
                                      </button>
                                    )}
                                    {lesson.video && lesson.video.status !== 'PROCESSING' && (
                                      <button
                                        onClick={() => deleteVideo(lesson)}
                                        className="text-xs text-slate-400 hover:text-red-600 px-1"
                                        aria-label="Delete video"
                                        title="Delete video"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => togglePublished(lesson)}
                                      className={`text-xs font-medium px-2 py-1 rounded ${lesson.isPublished ? 'text-slate-600 bg-slate-100 hover:bg-slate-200' : 'text-green-700 bg-green-50 hover:bg-green-100'}`}
                                    >
                                      {lesson.isPublished ? 'Unpublish' : 'Publish'}
                                    </button>
                                    <button
                                      onClick={() => openModal('material', lesson.id)}
                                      className="text-xs font-medium text-slate-600 hover:text-brand-700 bg-slate-100 hover:bg-brand-50 px-2 py-1 rounded flex items-center gap-1"
                                    >
                                      <Upload size={12} /> Material
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {videoLesson && (
        <VideoUploadModal
          lesson={videoLesson}
          onClose={() => setVideoLesson(null)}
          onUploaded={() => { setVideoLesson(null); onChanged(); }}
        />
      )}

      {previewVideo && <VideoPreviewModal video={previewVideo} onClose={() => setPreviewVideo(null)} />}

      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {modalType === 'material' ? 'Upload Study Material' : `Add ${modalType[0].toUpperCase()}${modalType.slice(1)}`}
              </h2>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {modalType === 'material' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">File *</label>
                  <input
                    type="file"
                    accept={ACCEPTED_FILES}
                    className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-medium"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <p className="text-xs text-slate-400 mt-1">PDF, Word, PowerPoint or image · max 200 MB</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title {modalType !== 'material' && '*'}
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder={modalType === 'material' ? 'Defaults to the file name' : 'Enter title'}
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required={modalType !== 'material'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  className="input-field resize-none h-20"
                  placeholder="Optional description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              {modalType === 'lesson' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Lesson Type</label>
                    <select
                      className="input-field"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      {lessonTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer mt-2">
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-brand-600 rounded border-slate-300"
                      checked={formData.isFree}
                      onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                    />
                    <span className="text-sm font-medium text-slate-700">Free Preview (available without purchase)</span>
                  </label>
                </>
              )}

              {modalType === 'material' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Material Type</label>
                  <select
                    className="input-field"
                    value={formData.materialType}
                    onChange={(e) => setFormData({ ...formData, materialType: e.target.value })}
                  >
                    {MATERIAL_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Saving...' : modalType === 'material' ? 'Upload' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

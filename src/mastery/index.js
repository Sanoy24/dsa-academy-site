// Part VIII: assessment pages that are app features rather than chapter files, keyed by their
// curriculum id. Each returns { node, destroy? }.
import { renderDrill } from './drill.js';
import { renderChallenges } from './challenges.js';
import { renderReport } from './report.js';
import { renderPlan } from './plan-view.js';
import { renderTimed } from '../views/interview.js';

export const MASTERY_VIEWS = {
  'pattern-drill': renderDrill,
  'mixed-challenges': renderChallenges,
  'timed-assessments': renderTimed,
  'readiness-report': renderReport,
  'revision-plan': renderPlan,
};

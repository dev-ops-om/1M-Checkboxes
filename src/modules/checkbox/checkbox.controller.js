import ApiResponse from '../../common/utils/ApiResponse.js';
import * as checkboxService from './checkbox.service.js';

export async function getCheckboxes(req, res, next) {
  try {
    const { start, limit } = req.query;
    const result = await checkboxService.getCheckboxSlice(start, limit);
    return ApiResponse.ok(res, 'Checkboxes fetched', result);
  } catch (error) {
    next(error);
  }
}

export async function getStats(req, res, next) {
  try {
    const stats = await checkboxService.getCheckboxStats();
    return ApiResponse.ok(res, 'Stats fetched', stats);
  } catch (error) {
    next(error);
  }
}
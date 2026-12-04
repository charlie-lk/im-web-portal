/**
 * Course Service
 */

app.factory('courseService', ['$http', 'API_URL', function($http, API_URL) {
  return {
    getPublishedCourses: function(params) {
      return $http.get(API_URL + '/courses', { params: params });
    },

    getCoursePreview: function() {
      return $http.get(API_URL + '/courses/preview');
    },

    getCourseDetails: function(id) {
      return $http.get(API_URL + '/courses/' + id);
    },

    getLessonById: function(id) {
      return $http.get(API_URL + '/lessons/' + id);
    },

    // Admin Course Management
    adminGetAllCourses: function(params) {
      return $http.get(API_URL + '/courses/admin/all', { params: params });
    },

    adminCreateCourse: function(courseData) {
      return $http.post(API_URL + '/courses/admin', courseData);
    },

    adminUpdateCourse: function(id, courseData) {
      return $http.put(API_URL + '/courses/admin/' + id, courseData);
    },

    adminDeleteCourse: function(id) {
      return $http.delete(API_URL + '/courses/admin/' + id);
    },

    // Admin Lesson Management
    adminGetLessons: function(courseId) {
      var config = courseId ? { params: { course_id: courseId } } : {};
      return $http.get(API_URL + '/lessons/admin/list', config);
    },

    adminCreateLesson: function(lessonData) {
      return $http.post(API_URL + '/lessons/admin', lessonData);
    },

    adminUpdateLesson: function(id, lessonData) {
      return $http.put(API_URL + '/lessons/admin/' + id, lessonData);
    },

    adminDeleteLesson: function(id) {
      return $http.delete(API_URL + '/lessons/admin/' + id);
    }
  };
}]);

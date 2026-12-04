/**
 * Watch Progress & History Service
 */

app.factory('watchService', ['$http', 'API_URL', function($http, API_URL) {
  return {
    saveProgress: function(lessonId, positionSeconds, durationSeconds) {
      return $http.post(API_URL + '/watch/progress', {
        lesson_id: lessonId,
        position_seconds: positionSeconds,
        duration_seconds: durationSeconds
      });
    },

    getLessonProgress: function(lessonId) {
      return $http.get(API_URL + '/watch/progress/' + lessonId);
    },

    getWatchHistory: function() {
      return $http.get(API_URL + '/watch/history');
    },

    getContinueWatching: function() {
      return $http.get(API_URL + '/watch/continue-watching');
    },

    getStudentDashboard: function() {
      return $http.get(API_URL + '/watch/dashboard');
    }
  };
}]);

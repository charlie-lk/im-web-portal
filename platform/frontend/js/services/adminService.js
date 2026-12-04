/**
 * Admin Management Service
 */

app.factory('adminService', ['$http', 'API_URL', function($http, API_URL) {
  return {
    getDashboardStats: function() {
      return $http.get(API_URL + '/admin/dashboard/stats');
    },

    getStudents: function(search) {
      var config = search ? { params: { search: search } } : {};
      return $http.get(API_URL + '/admin/students', config);
    },

    getVideos: function() {
      return $http.get(API_URL + '/videos/admin/list');
    },

    deleteVideo: function(filename) {
      return $http.delete(API_URL + '/videos/admin/' + filename);
    },

    uploadVideo: function(file, onProgress) {
      var formData = new FormData();
      formData.append('video', file);

      return $http.post(API_URL + '/videos/admin/upload', formData, {
        transformRequest: angular.identity,
        headers: { 'Content-Type': undefined },
        uploadEventHandlers: {
          progress: function(e) {
            if (e.lengthComputable && onProgress) {
              var percent = Math.round((e.loaded * 100) / e.total);
              onProgress(percent);
            }
          }
        }
      });
    },

    uploadSampleVideo: function(file, moduleSlug, onProgress) {
      var formData = new FormData();
      formData.append('video', file);
      if (moduleSlug) {
        formData.append('module_slug', moduleSlug);
      }

      return $http.post(API_URL + '/videos/admin/upload-sample', formData, {
        transformRequest: angular.identity,
        headers: { 'Content-Type': undefined },
        uploadEventHandlers: {
          progress: function(e) {
            if (e.lengthComputable && onProgress) {
              var percent = Math.round((e.loaded * 100) / e.total);
              onProgress(percent);
            }
          }
        }
      });
    }
  };
}]);

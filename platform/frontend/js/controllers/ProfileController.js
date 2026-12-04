/**
 * Student Profile Controller
 */

app.controller('ProfileController', ['$scope', '$rootScope', 'authService', 'notifyService', function($scope, $rootScope, authService, notifyService) {
  $scope.loading = true;
  $scope.saving = false;
  $scope.user = {};
  $scope.editData = { name: '' };

  $scope.loadProfile = function() {
    $scope.loading = true;
    authService.getMe()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.user = res.data.data.user;
          $scope.editData.name = $scope.user.name;
        }
      })
      .catch(function(err) {
        console.error('Failed to load profile:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.updateProfile = function() {
    if (!$scope.editData.name || $scope.editData.name.trim().length < 2) {
      notifyService.error('කරුණාකර වලංගු නමක් ඇතුළත් කරන්න.');
      return;
    }

    $scope.saving = true;
    authService.updateProfile($scope.editData.name)
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.user = res.data.data.user;
          $rootScope.currentUser = $scope.user;
          localStorage.setItem('edu_stream_user', JSON.stringify($scope.user));
          notifyService.success(res.data.message || 'Profile සාර්ථකව යාවත්කාලීන විය!');
        }
      })
      .catch(function(err) {
        var msg = (err.data && err.data.message) ? err.data.message : 'Profile යාවත්කාලීන කිරීමට නොහැකි විය.';
        notifyService.error(msg);
      })
      .finally(function() {
        $scope.saving = false;
      });
  };

  $scope.loadProfile();
}]);

/**
 * Admin Authentication Controller
 */

app.controller('AdminAuthController', ['$scope', '$location', '$rootScope', 'authService', 'notifyService', 
function($scope, $location, $rootScope, authService, notifyService) {
  $scope.loginData = {
    identifier: '',
    password: ''
  };
  $scope.loading = false;

  $scope.login = function() {
    if (!$scope.loginData.identifier || !$scope.loginData.password) {
      notifyService.error('කරුණාකර Email / Phone සහ Password ඇතුළත් කරන්න.');
      return;
    }

    $scope.loading = true;
    authService.adminLogin($scope.loginData.identifier, $scope.loginData.password)
      .then(function(res) {
        var data = res.data.data;
        authService.setSession(data.token, data.user);
        $rootScope.currentUser = data.user;
        notifyService.success(res.data.message || 'Admin Dashboard වෙත සාදරයෙන් පිළිගනිමු!');
        $location.path('/admin/dashboard');
      })
      .catch(function(err) {
        var msg = (err.data && err.data.message) ? err.data.message : 'Login අසාර්ථක විය. Credentials පරීක්ෂා කරන්න.';
        notifyService.error(msg);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };
}]);

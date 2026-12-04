/**
 * Toast Notification Service
 */

app.factory('notifyService', ['$rootScope', '$timeout', function($rootScope, $timeout) {
  $rootScope.toasts = [];

  function show(message, type) {
    var toast = {
      id: Date.now() + Math.random(),
      message: message,
      type: type || 'info'
    };

    $rootScope.toasts.push(toast);

    $timeout(function() {
      remove(toast.id);
    }, 4500);
  }

  function remove(id) {
    for (var i = 0; i < $rootScope.toasts.length; i++) {
      if ($rootScope.toasts[i].id === id) {
        $rootScope.toasts.splice(i, 1);
        break;
      }
    }
  }

  return {
    success: function(msg) { show(msg, 'success'); },
    error: function(msg) { show(msg, 'error'); },
    info: function(msg) { show(msg, 'info'); },
    remove: remove
  };
}]);

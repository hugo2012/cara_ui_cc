sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/routing/History",
    './Base',
    "sap/m/MessageBox"
], function (Controller, JSONModel, Filter, FilterOperator, History, Base, MessageBox) {
	"use strict";
    
    let _oFileBlob = null;

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.modules.BasicFileUploader", {
        onInit: function (oEvent){
            this.getView().setModel(new JSONModel({
                enableLink: false
            }), "fileUploadModel");
        },
        onAfterRendering: function (oEvent){
            this.getView().getModel("fileUploadModel").setProperty("/enableLink", false);
        },
		onFileChange: function (oEvent){
            let that = this;
            var oFile = oEvent.getParameters("files").files[0];
            that.promiseReadFileBlob(oFile).then((sDataUrl) => {
                _oFileBlob = Object.assign(oFile, { dataUrl: sDataUrl});

                that.getModel("fileUploadModel").setProperty("/fileName", oFile.name);
                that.getModel("fileUploadModel").setProperty("/dataUrl", sDataUrl);
                that.getModel("fileUploadModel").setProperty("/enableLink", true);
            
            });
        },

     

        promiseReadFileBlob: function (oFile){
            return new Promise((resolve, reject) => {
                var reader = new FileReader();
                reader.onload = function (e) {
                    var vBlob = e.currentTarget.result;
                    resolve(vBlob);
                        
                };
                reader.onerror = function (e){
                    reject(e);
                }
                reader.readAsDataURL(oFile);
            });
        },

        showErrorMessage: function (sMessage){
            this.getView().getModel("fileUploadModel").setProperty("/enableLink", false);
            MessageBox.error(sMessage);
        },

        uploadFile: function (sUrl, sSlug, oDataModel){
            let oFileUploader = this.getFileUploader();
            oFileUploader.setUploadUrl(sUrl);
            oFileUploader.addHeaderParameter(new sap.ui.unified.FileUploaderParameter({
                name: "SLUG",
                value: sSlug
            }));
            oFileUploader.addHeaderParameter(new sap.ui.unified.FileUploaderParameter({
                name: "x-csrf-token",
                value: oDataModel.getSecurityToken()
            }));

            oFileUploader.checkFileReadable().then(function() {
				oFileUploader.upload();
			}, function(error) {
				MessageToast.show("The file cannot be read. It may have changed.");
			}).then(function() {
				oFileUploader.clear();
			});
		},

        getFileBlob: function (){
            return _oFileBlob;
        },

        getFileUploader: function (){
            return this.byId("idFileUpload");
        }


	});
});
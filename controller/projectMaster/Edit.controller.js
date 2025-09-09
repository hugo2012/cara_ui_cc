sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base",
	"../modules/DataTracking",
	'sap/base/util/deepExtend'
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base, DataTracking, deepExtend) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.projectMaster.Edit", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return {
				entityDetail: oController.getView().getModel("createEditModel").getProperty("/r3tableData"),
				projectDetail: oController.getView().getModel("editRolloutModel").getProperty("/"),
				entityDetailTemp: oController.getView().getModel("createEditModel").getProperty("/r3TableEditData")
			}
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},


		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "filterModel"); // Combobox data

			this.getOwnerComponent().getRouter().getRoute("ProjectMaster-edit").attachPatternMatched(this.onObjectMatched, this);

			this.oR3Table = this.byId("r3Table");
			this.oR3TableViewTemplate = this.oR3Table.getBindingInfo("items").template;
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
		},
		onObjectMatched: function (oEvent) {
			this.getView().setModel(new JSONModel(), "editRolloutModel");
			this.getView().setModel(new JSONModel(), "selectionModel"); // Contain selected data
			this.getView().setModel(new JSONModel({
				r3tableData: [] // This data will be the main data for saving, editing
			}), "createEditModel"); // Storing create, edit data

			var oArg = oEvent.getParameter("arguments");
			var sMode = "create"; // Default mode

			if (oArg && oArg["?query"] && oArg["?query"].mode) {
				sMode = oArg["?query"].mode;
			}
			this.getView().getModel("selectionModel").setProperty("/pageMode", sMode);
			if (sMode === "edit") {
				var sProjId = null;
				if (oArg && oArg["?query"] && oArg["?query"].projectid) {
					sProjId = oArg["?query"].projectid;
				} else {
					this.onEditBack();
				}

				this.setBusy(true);
				Promise.allSettled([
					this.fillR3TableData(sProjId),
					this.fillShirtSizeCb(),
					this.fillSrcSycCb(),
					this.fillDesSysCb(),
					this.fillTemplateCb(),
					this.fillPlantType(),
					this.fillVertical()
				]).finally(() => {
					this.setBusy(false);
				})
				this.byId("pgRollOutDetails").setTitle("Edit Rollout Project");
			} else {
				this.setBusy(true);
				this.r3Table.reset.call(this);
				Promise.allSettled([
					this.fillShirtSizeCb(),
					this.fillSrcSycCb(),
					this.fillDesSysCb(),
					this.fillTemplateCb(),
					this.fillPlantType(),
					this.fillVertical()
				]).finally(() => {
					this.setBusy(false);
				})
				this.byId("pgRollOutDetails").setTitle("Create Rollout Project");
			}

		},
		onEditBack: function () {
			this.navTo("ProjectMaster", "view");
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			var bIsChanged = this.checkIfWorkingDataChanged(this.getView().getModel("editRolloutModel").getProperty("/"));
			var message = bIsChanged ? "Discard this draft?" : "Do you want to leave this page";
			sap.m.MessageBox.show(message, { //error msg box pop up//
				icon: sap.m.MessageBox.Icon.WARNING,
				title: "Warning",
				actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
				onClose: function (oAction) {
					if (oAction === "OK") {
						if (editCancle === "edit") {
							that.onEditBack();
						} else {
							that.onEditBack();
						}
					}
					return true;
				}

			});
		},
		onR3TableItemPress: function (oEvent){
			/*this.byId("furtherDetailPanel").setExpanded(true);
			this.byId("pgRollOutDetails").scrollToElement(this.byId("furtherDetailPanel"), 2000);*/
			var obj = oEvent.getSource().getBindingContext("createEditModel").getObject();
			this.getModel("globalDisplayModel").setProperty("/proj", obj);
			this.navTo("ProjectMaster", "furth", {
				mode: "edit",
				/*prjId: obj.Projid,
				gbId: obj.GbId,*/
				country: obj.Country,
				/*le: encodeURI(obj.Legal),
				r3cocode: obj.R3cocode,
				cocode: obj.Cocode,
				r3plant: obj.R3plant,
				plant: obj.Plant*/
			});		
		},
		
		fillPlantType: function () {
			return this.getService().getAllPlanType().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/PlantTypeList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		
		fillVertical: function () {
			return this.getService().getAllVertical().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/VerticalList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},

		fillR3TableData: function (sProjectId) {
			return this.getService().getAllRolloutProject().then(
				function (aData) {
					aData = aData.filter((oItem) => oItem.Projid === sProjectId).reverse();
					let mCheckMap = {};
					let aFilteredData = aData.reduce(function (aSum, oData) {
						let sKey = oData.GbId + oData.Legal + oData.Cocode + oData.R3cocode 
						+ oData.Plant + oData.R3plant;

						if (!mCheckMap[sKey]){
							aSum.push(oData);
							mCheckMap[sKey] = true;
						}

						return aSum;
					}, []);

					if (aFilteredData.length <= 0) {
						this.onEditBack();
					} else {
						this.getView().getModel("createEditModel").setProperty("/r3tableData", aFilteredData);
						this.getView().getModel("editRolloutModel").setProperty("/", aFilteredData[0]);
						this.r3Table.reset.call(this);
						this.dataTracking.setBeforeChangePoint(this);
					}
				}.bind(this),
				function (oError) {
					this.onEditBack();
				}.bind(this)
			);
		},
		fillTemplateCb: function () {
			return this.getService().getAllProjectTemplate().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/TemplateList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillShirtSizeCb: function () {
			return this.getService().getAllShirtSize().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/ShirtsizeList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillSrcSycCb: function () {
			return this.getService().getAllSourceSystem().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/SrcsysList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillDesSysCb: function () {
			return this.getService().getAllDesSystem().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/DessysList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},

		projectInfoForm: {
			onSaveBtnPress: function (oEvent) {
				let that = this;
				let aPayload = this.buildSavePayload(this.getView().getModel("createEditModel").getProperty("/r3tableData"));
				try {
					this.validatePayload(aPayload);
				} catch (oError) {
					sap.m.MessageBox.show(oError.message, {
						icon: sap.m.MessageBox.Icon.ERROR,
						title: "Error !"
					});

					// Optimize this later
					throw new Error("Validation Error")
				};

				that.setBusy(true);
				Promise.all(aPayload.map((oPayload) => that.getService().updateRolloutProject(oPayload))).then(
					function () {
						sap.m.MessageBox.show("Records Updated Successfully!", {
							icon: sap.m.MessageBox.Icon.SUCCESS,
							title: "Success"
						});
					},
					function (oError) {
						sap.m.MessageBox.show(that.getService().getErrorMessage(oError), {
							icon: sap.m.MessageBox.Icon.ERROR,
							title: "Error !"
						});
					}
				).finally(() => that.setBusy(false));
			}
		},

		r3Table: {
			mode: "view", // view, create, edit
			onSelectChange: function (oEvent) {
				if (this.oR3Table.getSelectedContexts().length > 0) {
					this.byId("editButton").setEnabled(true);
					this.byId("deleteButton").setEnabled(true);
				} else {
					this.byId("deleteButton").setEnabled(false);
					this.byId("deleteButton").setEnabled(false);
				}
			},
			onEditBtnPress: function (oEvent) {
				this.r3Table.mode = "edit";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
				this.byId("editButton").setVisible(false);
				this.byId("addButton").setVisible(false);
				this.byId("deleteButton").setVisible(false);
				this.byId("saveButton").setVisible(true);
				this.byId("cancelButton").setVisible(true);
				this.oR3Table.getSelectedContexts()[0].getObject().enableEdit = true;
				let aEditData = deepExtend([], this.getView().getModel("createEditModel").getProperty("/r3tableData"))
				delete this.oR3Table.getSelectedContexts()[0].getObject().enableEdit;
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", aEditData);

				this.r3Table.setMergeDuplicateMode.call(this, false);

				this.oR3Table.bindItems({
					path: "createEditModel>/r3TableEditData",
					template: this.r3Table.getEditTemplate(),
					templateShareable: true
				});
			},

			onAddBtnPress: function () {
				this.r3Table.mode = "create";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
				this.byId("editButton").setVisible(false);
				this.byId("addButton").setVisible(false);
				this.byId("deleteButton").setVisible(false);
				this.byId("saveButton").setVisible(true);
				this.byId("cancelButton").setVisible(true);
				let aEditData = deepExtend([], this.getView().getModel("createEditModel").getProperty("/r3tableData"))
				aEditData.push({
					enableEdit: true
				});
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", aEditData)

				this.r3Table.setMergeDuplicateMode.call(this, false);

				this.oR3Table.bindItems({
					path: "createEditModel>/r3TableEditData",
					template: this.r3Table.getEditTemplate(),
					templateShareable: true
				});
			},

			onSaveBtnPress: function () {
				let aTableEditData = this.getView().getModel("createEditModel").getProperty("/r3TableEditData");
				let aEditData = aTableEditData.filter((oData) => oData.enableEdit === true);
				delete aEditData.enableEdit;
				let aPayload = this.buildSavePayload(aEditData);
				let that = this;

				if (that.r3Table.mode === "create") {
					try {
						that.validatePayload(aPayload);
						that.getService().createRolloutProject(aPayload[0]).then(
							function () {
								sap.m.MessageBox.show("Record Created Successfully!", {
									icon: sap.m.MessageBox.Icon.SUCCESS,
									title: "Success"
								});

								// Get lastest date and reset view
								that.setBusy(true);
								that.fillR3TableData(aPayload[0].Projid).finally(() => {
									that.setBusy(false);
								})
							},
							function (oError) {
								sap.m.MessageBox.show(that.getService().getErrorMessage(oError), {
									icon: sap.m.MessageBox.Icon.ERROR,
									title: "Error !"
								});
							}

						);
					} catch (oError) {
						sap.m.MessageBox.show(oError.message, {
							icon: sap.m.MessageBox.Icon.ERROR,
							title: "Error !"
						});
					};

				} else {
					try {
						that.validatePayload(aPayload);
						that.getService().updateRolloutProject(aPayload[0]).then(
							function () {
								sap.m.MessageBox.show("Record Updated Successfully!", {
									icon: sap.m.MessageBox.Icon.SUCCESS,
									title: "Success"
								});

								// Get lastest date and reset view
								that.setBusy(true);
								that.fillR3TableData(aPayload[0].Projid).finally(() => {
									that.setBusy(false);
								})
							},
							function (oError) {
								sap.m.MessageBox.show(that.getService().getErrorMessage(oError), {
									icon: sap.m.MessageBox.Icon.ERROR,
									title: "Error !"
								});
							}

						);
					} catch (oError) {
						sap.m.MessageBox.show(oError.message, {
							icon: sap.m.MessageBox.Icon.ERROR,
							title: "Error !"
						});
					};
				}
			},

			onDeleteBtnPress: function () {
				let that = this;
				sap.m.MessageBox.warning("Do you want to delete this record", {
					actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
					emphasizedAction: sap.m.MessageBox.Action.OK,
					onClose: function (sAction) {
						if (sAction === sap.m.MessageBox.Action.OK) {

							let oDeleteData = that.oR3Table.getSelectedContexts()[0].getObject();
							that.setBusy(true);
							that.getService().deleteRolloutProject(oDeleteData).then((oRes) => {
								sap.m.MessageBox.success("Deletion successful");
							}).catch((oError) => {
								sap.m.MessageBox.error("Deletion failed");
							}).finally(() => {
								that.fillR3TableData(oDeleteData.Projid);
								that.setBusy(false);
							});
						}
					}
				});
			},

			onCancelBtnPress: function () {
				this.r3Table.reset.call(this);
			},

			reset: function () {
				this.r3Table.mode = "view";
				this.getView().getModel("selectionModel").setProperty("/r3TableMode", this.r3Table.mode);
				this.getView().getModel("createEditModel").setProperty("/r3TableEditData", []);
				this.byId("editButton").setVisible(true);
				this.byId("addButton").setVisible(true);
				this.byId("deleteButton").setVisible(true);
				this.byId("saveButton").setVisible(false);
				this.byId("cancelButton").setVisible(false);

				this.byId("editButton").setEnabled(false);
				this.byId("deleteButton").setEnabled(false);

				this.r3Table.setMergeDuplicateMode.call(this, true);
				this.oR3Table.bindItems({
					path: "createEditModel>/r3tableData",
					template: this.oR3TableViewTemplate,
					templateShareable: true
				});
			},

			setMergeDuplicateMode: function (bBoolean) {
				for (let oColumn of this.oR3Table.getColumns().slice(0, 5)) {
					oColumn.setMergeDuplicates(bBoolean);
				}

				if (bBoolean) {
					this.oR3Table.setMode(sap.m.ListMode.SingleSelectLeft);
				} else {
					this.oR3Table.setMode(sap.m.ListMode.None);
				}
			},

			getEditTemplate: function () {
				return new sap.m.ColumnListItem({
					cells: [
						new sap.m.Input({
							value: "{createEditModel>Country}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.Input({
							value: "{createEditModel>GbId}",
							enabled: "{= ${createEditModel>enableEdit} === true && ${selectionModel>/r3TableMode} !== 'edit'}"
						}),
						new sap.m.Input({
							value: "{createEditModel>Legal}",
							enabled: "{= ${createEditModel>enableEdit} === true && ${selectionModel>/r3TableMode} !== 'edit'}"
						}), new sap.m.Input({
							value: "{createEditModel>R3cocode}",
							enabled: "{= ${createEditModel>enableEdit} === true && ${selectionModel>/r3TableMode} !== 'edit'}"
						}), new sap.m.Input({
							value: "{createEditModel>Cocode}",
							enabled: "{= ${createEditModel>enableEdit} === true  && ${selectionModel>/r3TableMode} !== 'edit'}"
						}),
						new sap.m.Input({
							value: "{createEditModel>R3plant}",
							enabled: "{= ${createEditModel>enableEdit} === true  && ${selectionModel>/r3TableMode} !== 'edit'}"
						}),
						new sap.m.Input({
							value: "{createEditModel>Plant}",
							enabled: "{= ${createEditModel>enableEdit} === true  && ${selectionModel>/r3TableMode} !== 'edit'}"
						}),
						new sap.m.Input({
							value: "{createEditModel>Plantdesc}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.ComboBox({
							items: {
								path: "filterModel>/PlantTypeList",
								template: new sap.ui.core.Item({
									key: "{filterModel>plant_type}",
									text: "{filterModel>plant_type}"
								})
							},
							selectedKey: "{createEditModel>PlantType}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						}),
						new sap.m.ComboBox({
							items: {
								path: "filterModel>/SrcsysList",
								template: new sap.ui.core.Item({
									key: "{filterModel>Srcsys}",
									text: "{filterModel>Srcsys}"
								})
							},
							selectedKey: "{createEditModel>Srcsys}",
							enabled: "{= ${createEditModel>enableEdit} === true && ${selectionModel>/r3TableMode} !== 'edit'}"
						}),
						new sap.m.ComboBox({
							items: {
								path: "filterModel>/DessysList",
								template: new sap.ui.core.Item({
									key: "{filterModel>Descsys}",
									text: "{filterModel>Descsys}"
								})
							},
							selectedKey: "{createEditModel>Dessys}",
							enabled: "{= ${createEditModel>enableEdit} === true}"
						})
					]
				});
			}
		},

		convertFormDataToPayload: function () {
			let aFormUpdatedProperty = ["Projid", "Vertical", "Template", "Wave", "Workstream", "Shirtsize",
				"Startdate", "Enddate", "Projstatus"
			]
			let oFormData = this.getView().getModel("editRolloutModel").getData();
			let oPayload = {};
			for (let sProperty of aFormUpdatedProperty) {
				if ((sProperty === "Startdate" || sProperty === "Enddate") && oFormData[sProperty]) {
					oFormData[sProperty].setHours(oFormData[sProperty].getHours() + 12);
				}
				oPayload[sProperty] = oFormData[sProperty]
			}

			return oPayload;
		},

		buildSavePayload: function (aR3TableData) { // r3table data as param
			let oFormData = this.convertFormDataToPayload.call(this);
			let aSavePayload = [];

			// Apply form data to table data
			for (let oData of aR3TableData) {
				let oMergedData = Object.assign(oData, oFormData); // Merge r3table data and form data
				let oPayload = this.getDefaultPayload();

				for (let sKey of Object.keys(oPayload)) {
					oPayload[sKey] = oMergedData[sKey] || oPayload[sKey];
				}

				aSavePayload.push(oPayload);
			}

			return aSavePayload;

		},

		getDefaultPayload: function () {
			return {
				"Projid": "",
				"GbId": "",
				"Legal": "",
				"Plant": "",
				"Vertical": "",
				"R3plant": "",
				"Plantdesc": "",
				"Cocode": "",
				"R3cocode": "",
				"Wave": "",
				"Workstream": "",
				"Country": "",
				"Shirtsize": "",
				"Template": "",
				"Srcsys": "",
				"Dessys": "",
				"PlantType": "",
				"Startdate": null,
				"Enddate": null,
				"Projstatus": "",
				"SalesorgR3": "",
				"DivisionR3" : "",
				"DistriChR3" : "",
				"PurOrgR3" : "",
				"WarehouseR3": "",
				"WarehouseS4": ""
			}
		},

		validatePayload: function (aPayload) {
			let aRequiredProperty = ["Projid", "Template", "Vertical", "Wave",
				"Legal", "R3cocode", "GbId", "Cocode", "R3plant", "Plant"
			];

			for (let oPayload of aPayload) {
				for (let sProperty of aRequiredProperty) {
					if (!oPayload[sProperty]) {
						throw new Error("Please fill all mandatory fields");
					}
				}

				let oStartDate = oPayload["Startdate"];
				let oEndDate = oPayload["Enddate"];
				if (oEndDate && oStartDate && oEndDate.getTime() < oStartDate.getTime()) {
					throw new Error("End date must be larger or equal to Start date");
					return oRes;
				}
			}

			if (!aPayload || aPayload.length === 0) {
				throw new Error("Please create some value in R3 table");
			}
		},
		// _fnHandleSuccessSave: function (oOdata) {
		// 	this.setBusy(false);
		// 	// Edit
		// 	if (this.getView().getModel("selectionModel").getProperty("/pageMode") !== "create") {
		// 		sap.m.MessageBox.show("Record Updated Successfully!", {
		// 			icon: sap.m.MessageBox.Icon.SUCCESS,
		// 			title: "Success"
		// 		});
		// 		this.onEditBack();
		// 	} else {
		// 		this.getView().byId("ProjidInput").setValue(""),
		// 			this.getView().byId("GbIdInput").setValue(""),
		// 			this.getView().byId("LegalInput").setValue(""),
		// 			this.getView().byId("PlantInput").setValue(""),
		// 			this.getView().byId("PlantdescInput").setValue(""),
		// 			this.getView().byId("CocodeInput").setValue(""),
		// 			this.getView().byId("WaveInput").setValue(""),
		// 			this.getView().byId("WorkstreamInput").setValue(""),
		// 			this.getView().byId("CountryInput").setValue(""),
		// 			this.getView().byId("ShirtsizeInput").setValue(""),
		// 			this.getView().byId("TemplateInput").setValue(""),
		// 			this.getView().byId("SrcsysInput").setValue(""),
		// 			this.getView().byId("DessysInput").setValue(""),
		// 			this.getView().byId("StartdateInput").setValue(""),
		// 			this.getView().byId("EnddateInput").setValue(""),
		// 			this.getView().byId("ProjstatusInput").setValue("");
		// 		// this.getEditDetail();
		// 		this.setBeforeData(null); // No need to check change
		// 		sap.m.MessageBox.show("Record Updated Successfully!", {
		// 			icon: sap.m.MessageBox.Icon.SUCCESS,
		// 			title: "Success"
		// 		});
		// 	}
		// },
		// _fnHandleErrorSave: function (error) {
		// 	this.setBusy(false);
		// 	var responseError = JSON.parse(error.responseText);
		// 	var errorMessage = responseError.error && responseError.error.message && responseError.error.message.value;
		// 	sap.m.MessageBox.show(errorMessage, {
		// 		icon: sap.m.MessageBox.Icon.ERROR,
		// 		title: "Error"
		// 	});
		// },
	});

});